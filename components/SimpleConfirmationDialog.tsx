
import React from 'react';

interface SimpleConfirmationDialogProps {
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
    confirmText?: string;
    cancelText?: string;
}

export const SimpleConfirmationDialog: React.FC<SimpleConfirmationDialogProps> = ({
    title,
    message,
    onConfirm,
    onCancel,
    confirmText = 'ยืนยัน',
    cancelText = 'ยกเลิก',
}) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4 print-hidden" aria-modal="true" role="dialog" onClick={onCancel}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 transform transition-all" onClick={e => e.stopPropagation()}>
                <h3 className="text-xl font-bold text-gray-800">{title}</h3>
                <p className="mt-4 text-gray-600">{message}</p>
                <div className="mt-6 flex justify-end gap-3">
                    <button
                        onClick={onCancel}
                        className="px-5 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 transition"
                    >
                        {cancelText}
                    </button>
                    <button
                        onClick={onConfirm}
                        className="px-5 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
};
