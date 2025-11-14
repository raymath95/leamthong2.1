import React from 'react';
import type { Notification as NotificationType } from '../types';

interface NotificationItemProps {
    notification: NotificationType;
    onClose: (id: number) => void;
}

const NotificationItem: React.FC<NotificationItemProps> = ({ notification, onClose }) => {
    const { id, message, type } = notification;
    
    const typeClasses = {
        success: "bg-green-100 border border-green-400 text-green-800",
        error: "bg-red-100 border border-red-400 text-red-800",
        warning: "bg-yellow-100 border border-yellow-400 text-yellow-800",
    };

    const baseClasses = "p-4 rounded-lg shadow-xl flex items-start w-full animate-fade-in-right";

    const Icon = () => {
        if (type === 'success') {
            return (
                <svg className="w-6 h-6 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
            );
        }
        if (type === 'error') {
            return (
                <svg className="w-6 h-6 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l-2-2m0 0l-2-2m2 2l-2 2m2-2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
            );
        }
        if (type === 'warning') {
            return (
                <svg className="w-6 h-6 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                </svg>
            );
        }
        return null;
    };

    const renderMessage = () => {
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const parts = message.split(urlRegex);
        return parts.map((part, index) => {
            if (part.match(urlRegex)) {
                return <a key={index} href={part} target="_blank" rel="noopener noreferrer" className="underline font-medium hover:text-blue-600">{part}</a>;
            }
            return part;
        });
    };

    return (
        <div className={`${baseClasses} ${typeClasses[type]}`}>
            <Icon />
            <span className="flex-1 break-words">{renderMessage()}</span>
            <button onClick={() => onClose(id)} className="ml-4 p-1 rounded-full hover:bg-black/10 transition-colors" aria-label="Close notification">
                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
        </div>
    );
};


interface NotificationsProps {
    notifications: NotificationType[];
    onClose: (id: number) => void;
}

export const Notifications: React.FC<NotificationsProps> = ({ notifications, onClose }) => {
    return (
        <div aria-live="assertive" className="fixed inset-0 flex items-start justify-end p-4 sm:p-6 pointer-events-none z-50">
            <div className="w-full max-w-sm space-y-3">
                 {notifications.map((notification) => (
                    <div key={notification.id} className="pointer-events-auto">
                        <NotificationItem notification={notification} onClose={onClose} />
                    </div>
                ))}
            </div>
        </div>
    );
};