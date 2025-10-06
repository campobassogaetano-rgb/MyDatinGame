
"use client";

interface ChatNotificationProps {
  sender: string;
  message: string;
  onClose: () => void;
}

export default function ChatNotification({ sender, message, onClose }: ChatNotificationProps) {
  return (
    <div className="chat-notification-bubble" onClick={onClose}>
      <div className="font-bold text-lg font-headline" style={{color: 'white'}}>{sender}</div>
      <p className="text-base break-words">{message.length > 50 ? `${message.substring(0, 50)}...` : message}</p>
    </div>
  );
}
