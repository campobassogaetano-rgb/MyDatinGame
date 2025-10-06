
"use server";

import { validateUserWord, ValidateUserWordInput } from "@/ai/flows/validate-user-word";
import { database } from "@/lib/firebase";
import { ref, set, get, push, query, orderByChild, equalTo, remove, runTransaction, update, startAt, endAt, limitToLast, orderByValue } from "firebase/database";
import type { Post, Comment } from '@/lib/social';

export async function validateWordAction(input: ValidateUserWordInput) {
  try {
    const result = await validateUserWord(input);
    return { isValid: result.isValid };
  } catch (error) {
    console.error("Error in validateWordAction:", error);
    // In case of AI error, we can be permissive or strict.
    // Let's be strict and say it's not valid if the AI fails.
    return { isValid: false, error: "Validation service failed." };
  }
}

// THIS ACTION IS NO LONGER USED WITH FIREBASE AUTH, BUT KEPT FOR REFERENCE.
export async function saveUserAction(profileData: any) {
    try {
        // With Firebase Auth, we use the UID as the key, not a sanitized nickname.
        // This function is effectively deprecated but kept to avoid breaking old references
        // if they exist somewhere. A proper implementation uses the UID from the client.
        return { success: false, error: "This function is deprecated. Use client-side auth." };
    } catch (error) {
        console.error("Error saving user data:", error);
        return { success: false, error: "Failed to save user data." };
    }
}


export async function getUsersAction() {
    try {
        const usersRef = ref(database, 'users');
        const snapshot = await get(usersRef);
        if (snapshot.exists()) {
            return { success: true, users: snapshot.val() };
        }
        return { success: true, users: {} };
    } catch (error) {
        console.error("Error fetching users:", error);
        return { success: false, error: "Failed to fetch users." };
    }
}

export async function updateUserCoinsAction(userId: string, amount: number) {
    try {
        const userRef = ref(database, `users/${userId}/coins`);
        await runTransaction(userRef, (currentCoins) => {
            return (currentCoins || 0) + amount;
        });
        
        // After transaction, get the new coin value to return
        const snapshot = await get(userRef);
        return { success: true, newCoinValue: snapshot.val() };
    } catch (error) {
        console.error("Error updating user coins:", error);
        return { success: false, error: "Failed to update user coins." };
    }
}

export async function grantDailyBonusAction(userId: string) {
    if (!userId) return { success: false, error: 'User ID è richiesto.' };

    try {
        const userRef = ref(database, `users/${userId}`);
        const snapshot = await get(userRef);

        if (!snapshot.exists()) {
            return { success: false, error: 'Utente non trovato.' };
        }

        const userData = snapshot.val();
        const today = new Date().toISOString().split('T')[0];

        if (userData.coins === 0) {
            if (userData.lastBonusGranted !== today) {
                const newCoins = (userData.coins || 0) + 250;
                await update(userRef, {
                    coins: newCoins,
                    lastBonusGranted: today
                });
                return { 
                    success: true, 
                    bonusGranted: true, 
                    newCoinValue: newCoins, 
                    message: "Hai ricevuto 250 monete bonus!" 
                };
            } else {
                return { 
                    success: false, 
                    bonusGranted: false, 
                    newCoinValue: userData.coins, 
                    message: "Hai già riscattato il bonus oggi. Riprova domani!" 
                };
            }
        }
        
        return { 
            success: false, 
            bonusGranted: false, 
            newCoinValue: userData.coins, 
            message: "Il bonus è disponibile solo quando hai 0 monete." 
        };

    } catch (error) {
        console.error("Errore nella concessione del bonus:", error);
        return { success: false, error: 'Impossibile concedere il bonus.' };
    }
}


export async function updateUserStatsAction(userId: string, hasWon: boolean) {
    if (!userId) return { success: false, error: 'User ID- is required.' };
    const userRef = ref(database, `users/${userId}`);

    try {
        const snapshot = await get(userRef);
        if (!snapshot.exists()) {
            return { success: false, error: 'User not found.' };
        }

        const userData = snapshot.val();
        let currentLevel = userData.level || 1;
        let currentLp = userData.lp || 0;

        const pointsChange = hasWon ? 50 : -25;
        currentLp += pointsChange;

        let didLevelUp = false;
        let didLevelDown = false;
        
        const MAX_LEVEL = 26;
        const POINTS_PER_LEVEL = 100;

        // Level Up logic
        if (currentLp >= POINTS_PER_LEVEL && currentLevel < MAX_LEVEL) {
            currentLevel++;
            currentLp -= POINTS_PER_LEVEL;
            didLevelUp = true;
        }

        // Level Down logic
        if (currentLp < 0 && currentLevel > 1) {
            currentLevel--;
            currentLp = POINTS_PER_LEVEL + currentLp; // If lp was -10, new lp becomes 90 for the lower level
            didLevelDown = true;
        }
        

        await update(userRef, {
            level: currentLevel,
            lp: currentLp,
            // Also update wins/losses if we want to track them
            wins: hasWon ? (userData.wins || 0) + 1 : (userData.wins || 0),
            losses: !hasWon ? (userData.losses || 0) + 1 : (userData.losses || 0)
        });

        return { success: true, didLevelUp, didLevelDown, newLevel: currentLevel, newLp: currentLp };

    } catch (error) {
        console.error("Error updating user stats:", error);
        return { success: false, error: 'Failed to update user stats.' };
    }
}

export async function getOrCreateChatIdAction(userId1: string, userId2: string) {
    const sortedIds = [userId1, userId2].sort();
    const chatId = sortedIds.join('_');
    const chatRef = ref(database, `chats/${chatId}`);
    
    try {
        const snapshot = await get(chatRef);
        if (!snapshot.exists()) {
            // If chat doesn't exist, create it with participants info
            await set(chatRef, {
                participants: {
                    [userId1]: true,
                    [userId2]: true
                },
                createdAt: Date.now(),
                readBy: {
                    [userId1]: Date.now(),
                    [userId2]: Date.now(),
                }
            });
        }
        return { success: true, chatId: chatId };
    } catch (error) {
        console.error("Error getting or creating chat ID:", error);
        return { success: false, error: "Failed to get or create chat ID." };
    }
}

export async function sendMessageAction(chatId: string, senderId: string, senderName: string, content: { text?: string; imageUrl?: string; videoUrl?: string; videoFileUrl?: string }) {
    try {
        const messagesRef = ref(database, `chats/${chatId}/messages`);
        const newMessageRef = push(messagesRef);
        const timestamp = Date.now();
        await set(newMessageRef, {
            senderId,
            senderName,
            timestamp,
            ...content
        });

        // Also update the last message info for the chat
        let lastMessageText = content.text || '';
        if (content.imageUrl) lastMessageText = '📷 Immagine';
        if (content.videoUrl || content.videoFileUrl) lastMessageText = '📹 Video';

        await update(ref(database, `chats/${chatId}`), {
            lastMessage: {
                text: lastMessageText,
                timestamp: timestamp,
                senderId: senderId
            }
        });
        
        return { success: true };
    } catch (error) {
        console.error("Error sending message:", error);
        return { success: false, error: "Failed to send message." };
    }
}

export async function deleteChatAction(chatId: string) {
    try {
        const chatRef = ref(database, `chats/${chatId}`);
        await remove(chatRef);
        return { success: true };
    } catch (error) {
        console.error("Error deleting chat:", error);
        return { success: false, error: "Failed to delete chat." };
    }
}

export async function markChatAsReadAction(chatId: string, userId: string) {
    try {
        const readByRef = ref(database, `chats/${chatId}/readBy/${userId}`);
        await set(readByRef, Date.now());
        return { success: true };
    } catch (error) {
        console.error("Error marking chat as read:", error);
        return { success: false, error: "Failed to mark chat as read." };
    }
}

export async function resetLpAction(userId: string) {
    if (!userId) return { success: false, error: 'User ID is required.' };
    const userRef = ref(database, `users/${userId}`);

    try {
        const result = await runTransaction(userRef, (currentData) => {
            if (currentData) {
                // No cost for now, just reset LP
                currentData.lp = 0;
            }
            return currentData;
        });

        if (result.committed) {
            const finalData = result.snapshot.val();
            return { 
                success: true, 
                message: 'Punti Livello resettati a 0!',
                newCoins: finalData.coins,
                newLp: finalData.lp
            };
        } else {
            return { success: false, error: 'Transazione fallita.' };
        }
    } catch (error) {
        console.error("Error resetting LP:", error);
        return { success: false, error: 'Si è verificato un errore durante il reset dei punti.' };
    }
}

export async function sendFriendRequestAction(senderId: string, senderName: string, recipientId: string) {
    try {
        const notificationsRef = ref(database, `notifications/${recipientId}`);
        const newNotificationRef = push(notificationsRef);
        await set(newNotificationRef, {
            type: 'friend_request',
            senderId: senderId,
            senderName: senderName,
            timestamp: Date.now(),
            status: 'pending'
        });
        return { success: true };
    } catch (error) {
        console.error("Error sending friend request:", error);
        return { success: false, error: 'Failed to send friend request.' };
    }
}

export async function handleFriendRequestAction(notificationId: string, recipientId: string, recipientName: string, senderId: string, action: 'accept' | 'reject') {
    try {
        const notificationRef = ref(database, `notifications/${recipientId}/${notificationId}`);
        
        if (action === 'accept') {
            const updates: { [key: string]: any } = {};

            // 1. Add to friends lists for both users
            updates[`/friends/${recipientId}/${senderId}`] = true;
            updates[`/friends/${senderId}/${recipientId}`] = true;

            // 2. Remove the original friend request notification
            updates[`/notifications/${recipientId}/${notificationId}`] = null;
            
            // 3. Create a new notification for the original sender that the request was accepted
            const newNotificationRef = push(ref(database, `notifications/${senderId}`));
            updates[`/notifications/${senderId}/${newNotificationRef.key}`] = {
                type: 'friend_request_accepted',
                senderId: recipientId,
                senderName: recipientName,
                timestamp: Date.now(),
                status: 'read' // Or 'pending' if you want them to acknowledge it
            };

            await update(ref(database), updates);

        } else { // reject
            // Just remove the notification
            await remove(notificationRef);
        }
        return { success: true };
    } catch (error) {
        console.error("Error handling friend request:", error);
        return { success: false, error: 'Failed to handle friend request.' };
    }
}

export async function getNotificationsAction(userId: string) {
    try {
        const notificationsRef = ref(database, `notifications/${userId}`);
        const snapshot = await get(notificationsRef);
        if (snapshot.exists()) {
            return { success: true, notifications: snapshot.val() };
        }
        return { success: true, notifications: {} };
    } catch (error) {
        console.error("Error fetching notifications:", error);
        return { success: false, error: "Failed to fetch notifications." };
    }
}

export async function getFriendsAction(userId: string) {
    try {
        const friendsRef = ref(database, `friends/${userId}`);
        const snapshot = await get(friendsRef);
        if (snapshot.exists()) {
            const friendIds = Object.keys(snapshot.val());
            const usersResult = await getUsersAction();
            if (usersResult.success && usersResult.users) {
                const friendProfiles = friendIds.map(id => ({ id, ...usersResult.users[id] })).filter(u => u.nickname && u.email);
                return { success: true, friends: friendProfiles };
            }
        }
        return { success: true, friends: [] };
    } catch (error) {
        console.error("Error fetching friends:", error);
        return { success: false, error: "Failed to fetch friends." };
    }
}

export async function removeFriendAction(userId: string, friendId: string) {
    try {
        const updates: { [key: string]: null } = {};
        updates[`/friends/${userId}/${friendId}`] = null;
        updates[`/friends/${friendId}/${userId}`] = null;
        await update(ref(database), updates);
        return { success: true };
    } catch (error) {
        console.error("Error removing friend:", error);
        return { success: false, error: "Failed to remove friend." };
    }
}

export async function markNotificationAsReadAction(userId: string, notificationId: string) {
    try {
        const notificationRef = ref(database, `notifications/${userId}/${notificationId}`);
        await update(notificationRef, { status: 'read' });
        return { success: true };
    } catch (error) {
        console.error("Error marking notification as read:", error);
        return { success: false, error: "Failed to mark notification as read." };
    }
}


// GROUPS ACTIONS

export async function createGroupAction(groupData: { name: string, description: string, isPrivate: boolean, createdBy: string }) {
    try {
        const groupsRef = ref(database, 'groups');
        const newGroupRef = push(groupsRef);
        const groupId = newGroupRef.key;

        if (!groupId) throw new Error("Failed to generate group ID.");
        
        const timestamp = Date.now();

        await set(newGroupRef, {
            ...groupData,
            createdAt: timestamp,
            members: {
                [groupData.createdBy]: true
            },
            id: groupId,
            readBy: {
                [groupData.createdBy]: timestamp
            }
        });
        
        // Add group to user's group list
        await set(ref(database, `user_groups/${groupData.createdBy}/${groupId}`), true);

        return { success: true, groupId };
    } catch (error) {
        console.error("Error creating group:", error);
        return { success: false, error: "Failed to create group." };
    }
}

export async function getGroupsForUserAction(userId: string) {
    try {
        const userGroupsRef = ref(database, `user_groups/${userId}`);
        const snapshot = await get(userGroupsRef);
        if (!snapshot.exists()) {
            return { success: true, groups: [] };
        }
        const groupIds = Object.keys(snapshot.val());
        const groupsPromises = groupIds.map(id => get(ref(database, `groups/${id}`)));
        const groupsSnapshots = await Promise.all(groupsPromises);
        
        const groups = groupsSnapshots.map(snap => {
            if (!snap.exists()) return null;
            const groupData = snap.val();
            const lastMessage = groupData.lastMessage || { timestamp: 0 };
            const lastRead = groupData.readBy?.[userId] || 0;
            return { 
                ...groupData,
                unread: lastMessage.senderId !== userId && lastMessage.timestamp > lastRead
            };
        }).filter(Boolean);

        return { success: true, groups };
    } catch (error) {
        console.error("Error fetching user groups:", error);
        return { success: false, error: "Failed to fetch user groups." };
    }
}

export async function getGroupDetailsAction(groupId: string) {
    try {
        const groupRef = ref(database, `groups/${groupId}`);
        const snapshot = await get(groupRef);
        if (snapshot.exists()) {
            return { success: true, group: snapshot.val() };
        }
        return { success: false, error: "Group not found." };
    } catch(error) {
        console.error("Error fetching group details:", error);
        return { success: false, error: "Failed to fetch group details." };
    }
}

export async function searchGroupsAction(searchTerm: string) {
    try {
        const groupsRef = query(ref(database, 'groups'), orderByChild('name'), startAt(searchTerm), endAt(searchTerm + '\uf8ff'));
        const snapshot = await get(groupsRef);
        if (snapshot.exists()) {
            const groups = Object.values(snapshot.val());
            return { success: true, groups: groups.filter((g: any) => !g.isPrivate) }; // Only return public groups in search
        }
        return { success: true, groups: [] };
    } catch (error) {
        console.error("Error searching groups:", error);
        return { success: false, error: "Failed to search groups." };
    }
}

export async function sendGroupMessageAction(groupId: string, senderId: string, senderName: string, content: { text?: string; imageUrl?: string; videoUrl?: string; }) {
    try {
        const messagesRef = ref(database, `group_messages/${groupId}`);
        const newMessageRef = push(messagesRef);
        const timestamp = Date.now();
        await set(newMessageRef, { senderId, senderName, timestamp, ...content });

        let lastMessageText = content.text || '';
        if (content.imageUrl) lastMessageText = '📷 Immagine';
        if (content.videoUrl) lastMessageText = '📹 Video';

        const groupRef = ref(database, `groups/${groupId}`);
        await update(groupRef, {
            lastMessage: {
                text: lastMessageText,
                timestamp: timestamp,
                senderName: senderName,
                senderId: senderId,
            }
        });
        
        // Also update the sender's read timestamp
        await update(ref(database, `groups/${groupId}/readBy`), {
            [senderId]: timestamp
        });
        
        return { success: true };
    } catch (error) {
        console.error("Error sending group message:", error);
        return { success: false, error: "Failed to send group message." };
    }
}

export async function getGroupMessagesAction(groupId: string) {
    try {
        const messagesRef = ref(database, `group_messages/${groupId}`);
        const snapshot = await get(messagesRef);
        const messages = snapshot.exists() ? snapshot.val() : {};
        return { success: true, messages };
    } catch (error) {
        console.error("Error fetching group messages:", error);
        return { success: false, error: "Failed to fetch group messages." };
    }
}

export async function markGroupChatAsReadAction(groupId: string, userId: string) {
    try {
        const readByRef = ref(database, `groups/${groupId}/readBy/${userId}`);
        await set(readByRef, Date.now());
        return { success: true };
    } catch (error) {
        console.error("Error marking group chat as read:", error);
        return { success: false, error: "Failed to mark group chat as read." };
    }
}

export async function deleteGroupAction(groupId: string, userId: string) {
    try {
        const groupRef = ref(database, `groups/${groupId}`);
        const snapshot = await get(groupRef);

        if (!snapshot.exists()) {
            return { success: false, error: "Gruppo non trovato." };
        }

        const groupData = snapshot.val();
        if (groupData.createdBy !== userId) {
            return { success: false, error: "Solo il creatore può eliminare il gruppo." };
        }

        // Proceed with deletion
        const updates: { [key: string]: null } = {};
        
        // 1. Delete group main data
        updates[`/groups/${groupId}`] = null;
        
        // 2. Delete group messages
        updates[`/group_messages/${groupId}`] = null;

        // 3. Remove group from each member's list
        const members = groupData.members ? Object.keys(groupData.members) : [];
        for (const memberId of members) {
            updates[`/user_groups/${memberId}/${groupId}`] = null;
        }

        await update(ref(database), updates);

        return { success: true };
    } catch (error) {
        console.error("Error deleting group:", error);
        return { success: false, error: "Si è verificato un errore durante l'eliminazione del gruppo." };
    }
}


export async function sendGroupInvitationAction(senderId: string, recipientId: string, groupId: string, groupName: string) {
    try {
        const notificationsRef = ref(database, `notifications/${recipientId}`);
        const newNotificationRef = push(notificationsRef);
        await set(newNotificationRef, {
            type: 'group_invitation',
            senderId: senderId,
            groupId: groupId,
            groupName: groupName,
            timestamp: Date.now(),
            status: 'pending'
        });
        return { success: true };
    } catch (error) {
        console.error("Error sending group invitation:", error);
        return { success: false, error: 'Failed to send group invitation.' };
    }
}

export async function handleGroupInvitationAction(notificationId: string, recipientId: string, groupId: string, action: 'accept' | 'reject') {
    try {
        const notificationRef = ref(database, `notifications/${recipientId}/${notificationId}`);
        
        if (action === 'accept') {
            await update(notificationRef, { status: 'accepted' });
            // Add user to group members and group to user's list
            const updates: { [key: string]: any } = {};
            updates[`/groups/${groupId}/members/${recipientId}`] = true;
            updates[`/user_groups/${recipientId}/${groupId}`] = true;
            await update(ref(database), updates);
        } else { // reject
            await remove(notificationRef); // Or update status to 'rejected'
        }
        
        return { success: true };
    } catch (error) {
        console.error("Error handling group invitation:", error);
        return { success: false, error: 'Failed to handle group invitation.' };
    }
}

export async function deleteUserAccountAction(userId: string) {
    try {
        const dbRef = ref(database);
        const updates: { [key: string]: null } = {};

        // 1. Get friends list to remove bidirectional friendship
        const friendsSnapshot = await get(ref(dbRef, `/friends/${userId}`));
        if (friendsSnapshot.exists()) {
            const friendIds = Object.keys(friendsSnapshot.val());
            for (const friendId of friendIds) {
                updates[`/friends/${friendId}/${userId}`] = null;
            }
        }

        // 2. Find all groups created by the user to delete them completely
        const groupsSnapshot = await get(query(ref(dbRef, 'groups'), orderByChild('createdBy'), equalTo(userId)));
        if (groupsSnapshot.exists()) {
            const createdGroups = groupsSnapshot.val();
            for (const groupId in createdGroups) {
                await deleteGroupAction(groupId, userId); // Use existing action for full cleanup
            }
        }

        // 3. Prepare to delete all primary user data
        updates[`/users/${userId}`] = null;
        updates[`/friends/${userId}`] = null;
        updates[`/notifications/${userId}`] = null;
        updates[`/user_groups/${userId}`] = null;
        // Note: Chat messages will remain but without the user's profile info, becoming partially anonymous.
        // Fully deleting all user's messages from all chats is a very heavy operation.

        await update(dbRef, updates);

        return { success: true };
    } catch (error: any) {
        console.error("Error deleting user account:", error);
        return { success: false, error: "Failed to delete user account: " + error.message };
    }
}

export async function removeMemberFromGroupAction(groupId: string, memberIdToRemove: string, currentUserId: string) {
    try {
        const groupRef = ref(database, `groups/${groupId}`);
        const snapshot = await get(groupRef);

        if (!snapshot.exists()) {
            return { success: false, error: "Gruppo non trovato." };
        }

        const groupData = snapshot.val();
        if (groupData.createdBy !== currentUserId) {
            return { success: false, error: "Solo il creatore può rimuovere i membri." };
        }
        
        if (memberIdToRemove === currentUserId) {
             return { success: false, error: "Non puoi rimuovere te stesso." };
        }

        const updates: { [key: string]: null } = {};
        updates[`/groups/${groupId}/members/${memberIdToRemove}`] = null;
        updates[`/user_groups/${memberIdToRemove}/${groupId}`] = null;
        
        await update(ref(database), updates);
        
        return { success: true };
    } catch (error) {
        console.error("Error removing member:", error);
        return { success: false, error: "Si è verificato un errore durante la rimozione del membro." };
    }
}

// SOCIAL ACTIONS
export async function createPostAction(postData: Omit<Post, 'id' | 'userName' | 'userAvatar' | 'timestamp' | 'commentsData' | 'likers'>) {
    try {
        const postsRef = ref(database, 'posts');
        const newPostRef = push(postsRef);

        const newPost: any = {
            ...postData,
            timestamp: Date.now(),
            views: 0
        };
        
        // Filter out null/undefined values before setting, but allow empty strings
        const finalPostData = Object.fromEntries(
            Object.entries(newPost).filter(([_, v]) => v !== null && v !== undefined)
        );

        await set(newPostRef, finalPostData);
        return { success: true, postId: newPostRef.key };
    } catch (error: any) {
        console.error("Error creating post:", error);
        return { success: false, error: `Failed to create post: ${error.message}` };
    }
}

export async function likePostAction(postId: string, userId: string) {
    try {
        const postLikesRef = ref(database, `posts/${postId}/likers/${userId}`);
        const snapshot = await get(postLikesRef);
        if (snapshot.exists()) {
            await remove(postLikesRef); // Unlike
        } else {
            await set(postLikesRef, true); // Like
        }
        return { success: true };
    } catch (error) {
        console.error("Error liking post:", error);
        return { success: false, error: "Failed to update like status." };
    }
}

export async function addCommentAction(postId: string, commentData: Omit<Comment, 'id' | 'timestamp'>) {
    try {
        const commentsRef = ref(database, `posts/${postId}/comments`);
        const newCommentRef = push(commentsRef);
        await set(newCommentRef, { ...commentData, timestamp: Date.now() });
        return { success: true };
    } catch (error) {
        console.error("Error adding comment:", error);
        return { success: false, error: "Failed to add comment." };
    }
}

export async function deletePostAction(postId: string, userId: string) {
    try {
        const postRef = ref(database, `posts/${postId}`);
        const snapshot = await get(postRef);
        if (snapshot.exists() && snapshot.val().userId === userId) {
            await remove(postRef);
            return { success: true };
        } else {
            return { success: false, error: "Post not found or permission denied." };
        }
    } catch (error) {
        console.error("Error deleting post:", error);
        return { success: false, error: "Failed to delete post." };
    }
}

export async function updateUserBioAction(userId: string, data: any) {
    try {
        const userRef = ref(database, `users/${userId}`);
        await update(userRef, data);
        return { success: true };
    } catch (error) {
        console.error("Error updating bio:", error);
        return { success: false, error: 'Failed to update bio.' };
    }
}

export async function updateUserPhotosAction(userId: string, data: { photos?: any[], videos?: any[] }) {
    try {
        const userRef = ref(database, `users/${userId}`);
        const updates: any = {};
        if (data.photos) updates['media/photos'] = data.photos;
        if (data.videos) updates['media/videos'] = data.videos;
        
        await update(userRef, updates);
        return { success: true };
    } catch (error) {
        console.error("Error updating user media:", error);
        return { success: false, error: 'Failed to update media.' };
    }
}
    
export async function incrementPostViewAction(postId: string) {
    try {
        const postRef = ref(database, `posts/${postId}/views`);
        await runTransaction(postRef, (currentViews) => {
            return (currentViews || 0) + 1;
        });
        return { success: true };
    } catch (error) {
        console.error("Error incrementing post view:", error);
        return { success: false, error: "Failed to increment post view." };
    }
}
    
// System Actions for Rankings

async function getLatestSystemPostTimestamp(announcerId: string): Promise<number> {
    const postsRef = ref(database, 'posts');
    const snapshot = await get(postsRef);
    if (snapshot.exists()) {
        const allPosts = snapshot.val();
        let latestTimestamp = 0;
        for (const postId in allPosts) {
            const post = allPosts[postId] as Post;
            if (post.userId === announcerId && post.timestamp > latestTimestamp) {
                latestTimestamp = post.timestamp;
            }
        }
        return latestTimestamp;
    }
    return 0; // No post found
}


export async function getLastRankingPostTimestampAction(): Promise<number> {
    return getLatestSystemPostTimestamp('system-announcer');
}

export async function createSystemPostAndNotificationsAction(data: { allUserIds: string[], photoWinner: string, videoWinner: string }) {
    const { allUserIds, photoWinner, videoWinner } = data;

    try {
        const updates: { [key: string]: any } = {};
        const now = Date.now();

        // 1. Create System Post
        const postText = `Congratulazioni ai campioni della settimana! 🏆\nFoto Star: ${photoWinner}\nVideo Star: ${videoWinner}\n\nScopri la classifica completa e scala le vette per diventare la prossima stella!`;
        const newPostRef = push(ref(database, 'posts'));
        const postId = newPostRef.key;
        updates[`/posts/${postId}`] = {
            userId: 'system-announcer',
            postText: postText,
            privacy: 'tutti',
            timestamp: now,
            views: 0,
        };

        // 2. Create Notifications for all users
        const notificationMessage = `Le nuove classifiche di Video Star sono state pubblicate! 🎉`;
        allUserIds.forEach(userId => {
            const newNotifRef = push(ref(database, `notifications/${userId}`));
            updates[`/notifications/${userId}/${newNotifRef.key}`] = {
                type: 'system_announcement',
                senderId: 'system-announcer',
                senderName: 'Video Star',
                message: notificationMessage,
                link: '/video-star',
                timestamp: now,
                status: 'pending'
            };
        });
        
        await update(ref(database), updates);

        return { success: true };
    } catch (error) {
        console.error("Error creating system post and notifications:", error);
        return { success: false, error: "Failed to create system post." };
    }
}

export async function getLastLeaderboardPostTimestampAction(): Promise<number> {
    return getLatestSystemPostTimestamp('lettrix-words-announcer');
}

export async function createLeaderboardSystemPostAndNotificationsAction(data: { allUserIds: string[], winnerName: string }) {
    const { allUserIds, winnerName } = data;

    try {
        const updates: { [key: string]: any } = {};
        const now = Date.now();

        // 1. Create System Post for Leaderboard
        const postText = `Nuova classifica giornaliera di LettriX Words! 👑\nIl campione di oggi è ${winnerName}!\n\nChi sarà il prossimo a dominare la classifica? Entra e gioca!`;
        const newPostRef = push(ref(database, 'posts'));
        const postId = newPostRef.key;
        updates[`/posts/${postId}`] = {
            userId: 'lettrix-words-announcer',
            postText: postText,
            privacy: 'tutti',
            timestamp: now,
            views: 0,
        };

        // 2. Create Notifications for all users
        const notificationMessage = `La classifica di LettriX Words è stata aggiornata! 🏆`;
        allUserIds.forEach(userId => {
            const newNotifRef = push(ref(database, `notifications/${userId}`));
            updates[`/notifications/${userId}/${newNotifRef.key}`] = {
                type: 'system_announcement',
                senderId: 'lettrix-words-announcer',
                senderName: 'Lettrix Words',
                message: notificationMessage,
                link: '/leaderboard',
                timestamp: now,
                status: 'pending'
            };
        });
        
        await update(ref(database), updates);

        return { success: true };
    } catch (error) {
        console.error("Error creating leaderboard system post and notifications:", error);
        return { success: false, error: "Failed to create leaderboard system post." };
    }
}
    

    




