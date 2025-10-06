
export type PrivacySetting = "tutti" | "amici" | "solo io";

export type Post = {
    id: string;
    userId: string;
    userName: string;
    userAvatar: string;
    timestamp: number;
    postText: string;
    likers: string[];
    commentsData?: Comment[];
    photo?: string;
    videoUrl?: string;
    videoFile?: string;
    privacy: PrivacySetting;
    republishedFrom?: string;
    views?: number;
};

export type Comment = {
    id: string;
    userId: string;
    userName: string;
    userAvatar?: string;
    text: string;
    timestamp: number;
};

export interface MediaItem {
    id: string;
    type: 'image' | 'video';
    url: string;
    isYouTube: boolean;
    timestamp: number;
}
