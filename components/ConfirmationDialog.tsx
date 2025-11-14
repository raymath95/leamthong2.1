import React from 'react';

interface ConfirmationDialogProps {
    title: string;
    message: string;
    onConfirmOverwrite: () => void;
    onConfirmMerge: () => void;
    onClose: () => void;
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
    title,
    message,
    onConfirmOverwrite,
    onConfirmMerge,
    onClose,
}) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4" aria-modal="true" role="dialog" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 transform transition-all" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-start">
                    <h3 className="text-xl font-bold text-gray-800">{title}</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition text-2xl font-bold leading-none" aria-label="Close dialog">&times;</button>
                </div>
                <p className="mt-4 text-gray-600 whitespace-pre-wrap">{message}</p>
                <div className="mt-6 flex flex-col sm:flex-row justify-end gap-3">
                    <button
                        onClick={onConfirmMerge}
                        className="px-5 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-75 transition"
                    >
                        รวมยอดขาย (Merge)
                    </button>
                    <button
                        onClick={onConfirmOverwrite}
                        className="px-5 py-2 bg-red-600 text-white font-semibold rounded-lg shadow-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-75 transition"
                    >
                        เขียนทับ (Overwrite)
                    </button>
                </div>
            </div>
        </div>
    );
};