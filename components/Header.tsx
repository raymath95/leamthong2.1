import React from 'react';

export const Header: React.FC = () => {
    return (
        <header className="bg-white shadow-md">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center h-20">
                    <h1 className="text-2xl md:text-3xl font-bold text-green-700">ติดตามการขายปุ๋ย</h1>
                </div>
            </div>
        </header>
    );
};