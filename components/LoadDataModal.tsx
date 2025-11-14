import React from 'react';
import { CloseIcon } from './icons/CloseIcon';
import { SpinnerIcon } from './icons/SpinnerIcon';

interface LoadDataModalProps {
    isOpen: boolean;
    onClose: () => void;
    availableMonths: Record<string, string[]>;
    onLoadMonth: (year: string, month: string) => void;
    onLoadAll: () => void;
    isLoading: boolean;
}

export const LoadDataModal: React.FC<LoadDataModalProps> = ({ isOpen, onClose, availableMonths, onLoadMonth, onLoadAll, isLoading }) => {
    if (!isOpen) return null;

    const years = Object.keys(availableMonths).sort((a, b) => parseInt(b) - parseInt(a));

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div role="dialog" aria-modal="true" aria-labelledby="load-data-title" className="bg-gray-50 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <header className="p-5 border-b border-gray-200 flex justify-between items-center bg-white rounded-t-2xl sticky top-0 z-10">
                    <h2 id="load-data-title" className="text-xl font-bold text-gray-800">เลือกข้อมูลจาก Google Sheet เพื่อโหลด</h2>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onLoadAll}
                            disabled={isLoading || years.length === 0}
                            className="px-4 py-2 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-75 transition duration-300 ease-in-out flex items-center disabled:bg-gray-400 disabled:cursor-not-allowed"
                        >
                            โหลดทั้งหมด
                        </button>
                        <button onClick={onClose} className="p-2 rounded-full text-gray-500 bg-gray-100 hover:bg-gray-200 hover:text-gray-700 transition" aria-label="Close">
                            <CloseIcon />
                        </button>
                    </div>
                </header>
                <main className="p-6 overflow-y-auto flex-grow">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-600">
                            <SpinnerIcon />
                            <p className="mt-3">กำลังค้นหารายการข้อมูล...</p>
                        </div>
                    ) : years.length > 0 ? (
                        <div className="space-y-6">
                            {years.map(year => (
                                <div key={year}>
                                    <h3 className="text-lg font-semibold text-gray-700 border-b-2 border-green-200 pb-2 mb-3">{`ปี ${year}`}</h3>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                                        {availableMonths[year].map(month => (
                                            <button
                                                key={`${year}-${month}`}
                                                onClick={() => onLoadMonth(year, month)}
                                                className="w-full text-center px-4 py-3 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-green-100 hover:border-green-500 hover:text-green-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-75 transition-all duration-200 ease-in-out font-medium text-gray-700"
                                            >
                                                {month}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-10 text-gray-500">
                            <p className="text-lg">ไม่พบข้อมูลใน Google Sheet</p>
                            <p>กรุณาตรวจสอบว่ามีการบันทึกข้อมูลแล้วหรือไม่</p>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
};