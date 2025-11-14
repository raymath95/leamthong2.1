import React, { useState, useCallback, useMemo } from 'react';
import { MONTHS } from '../constants';
import { UploadIcon } from './icons/UploadIcon';

const ModernSpinner: React.FC = () => (
    <svg width="48" height="48" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="text-green-600">
        <style>{`.spinner_V8m1{transform-origin:center;animation:spinner_zKoa 2s linear infinite}.spinner_V8m1 circle{stroke-linecap:round;animation:spinner_YpZS 1.5s ease-in-out infinite}@keyframes spinner_zKoa{100%{transform:rotate(360deg)}}@keyframes spinner_YpZS{0%{stroke-dasharray:0 150;stroke-dashoffset:0}47.5%{stroke-dasharray:42 150;stroke-dashoffset:-16}95%,100%{stroke-dasharray:42 150;stroke-dashoffset:-59}}`}</style>
        <g className="spinner_V8m1">
            <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="3"></circle>
        </g>
    </svg>
);

interface FileUploadProps {
    onFileUpload: (file: File) => void;
    setSelectedYear: (year: string) => void;
    selectedYear: string;
    setSelectedMonth: (month: string) => void;
    selectedMonth: string;
    isLoading: boolean;
    loadingMessage: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFileUpload, setSelectedYear, selectedYear, setSelectedMonth, selectedMonth, isLoading, loadingMessage }) => {
    const [dragActive, setDragActive] = useState(false);

    const years = useMemo(() => {
        const currentYear = new Date().getFullYear();
        return Array.from({ length: 6 }, (_, i) => (currentYear - i).toString());
    }, []);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            onFileUpload(e.target.files[0]);
            e.target.value = '';
        }
    };
    
    const handleDrag = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (isLoading) return;
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    }, [isLoading]);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (isLoading) return;
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            onFileUpload(e.dataTransfer.files[0]);
        }
    }, [isLoading, onFileUpload]);

    return (
        <div className="bg-white p-6 md:p-8 rounded-2xl shadow-lg border border-gray-100 relative overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Step 1: Year */}
                <div className="flex flex-col">
                    <div className="flex items-center mb-4">
                        <span className="flex items-center justify-center w-8 h-8 rounded-full bg-green-600 text-white text-lg font-bold mr-3 shrink-0">1</span>
                        <h3 className="text-lg font-semibold text-gray-800">เลือกปี</h3>
                    </div>
                    <div className="relative">
                        <select
                            id="year-select"
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(e.target.value)}
                            className="w-full appearance-none p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition bg-gray-50 font-semibold text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={isLoading}
                        >
                            {years.map(year => (
                                <option key={year} value={year}>{year}</option>
                            ))}
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                             <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                        </div>
                    </div>
                </div>

                {/* Step 2: Month */}
                <div className="flex flex-col">
                    <div className="flex items-center mb-4">
                        <span className="flex items-center justify-center w-8 h-8 rounded-full bg-green-600 text-white text-lg font-bold mr-3 shrink-0">2</span>
                        <h3 className="text-lg font-semibold text-gray-800">เลือกเดือน</h3>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                        {MONTHS.map(month => (
                            <button
                                key={month}
                                onClick={() => setSelectedMonth(month)}
                                disabled={isLoading}
                                className={`px-2 py-2 text-sm font-semibold rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed ${
                                    selectedMonth === month
                                        ? 'bg-green-600 text-white shadow'
                                        : 'bg-gray-100 text-gray-700 hover:bg-green-100 hover:text-green-800'
                                }`}
                            >
                                {month}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Step 3: Upload */}
                <div className="flex flex-col">
                     <div className="flex items-center mb-4">
                        <span className="flex items-center justify-center w-8 h-8 rounded-full bg-green-600 text-white text-lg font-bold mr-3 shrink-0">3</span>
                         <h3 className="text-lg font-semibold text-gray-800">อัพโหลดไฟล์</h3>
                    </div>
                    <div className="flex-grow">
                        <label 
                            htmlFor="file-upload" 
                            onDragEnter={handleDrag}
                            className={`relative flex flex-col items-center justify-center w-full h-full border-2 border-dashed rounded-lg transition-all duration-300 ${isLoading ? 'cursor-not-allowed bg-gray-200 border-gray-300' : 'cursor-pointer'} ${dragActive ? 'border-green-500 bg-green-50 scale-105 shadow-inner' : 'border-gray-300 bg-gray-50 hover:bg-green-50 hover:border-green-400'}`}
                        >
                            {isLoading ? (
                                <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm z-10">
                                    <ModernSpinner />
                                    <span className="mt-4 text-gray-700 font-semibold animate-pulse">{loadingMessage || 'กำลังประมวลผล...'}</span>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center p-5 text-center">
                                    <UploadIcon className="w-12 h-12 mb-4 text-gray-400" />
                                    <p className="mb-2 text-sm text-gray-600">
                                        <span className="font-semibold text-green-700">คลิกเพื่ออัพโหลด</span> หรือลากไฟล์มาวาง
                                    </p>
                                    <p className="text-xs text-gray-500">รองรับ: JPG, PNG, CSV, XLSX, PDF</p>
                                </div>
                             )}
                            <input id="file-upload" type="file" className="hidden" onChange={handleFileChange} accept="image/*,.csv,.xls,.xlsx,.pdf" disabled={isLoading} />
                        </label>
                    </div>
                </div>
            </div>
            {dragActive && !isLoading && <div className="absolute w-full h-full top-0 left-0 rounded-2xl" onDragEnter={handleDrag} onDragLeave={handleDrag} onDrop={handleDrop} onDragOver={handleDrag}></div>}
        </div>
    );
};