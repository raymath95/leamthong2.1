import React from 'react';

const SkeletonRow: React.FC = () => (
    <div className="flex items-center space-x-4 p-4 border-b border-gray-200">
        <div className="h-6 w-6 rounded-full bg-gray-300"></div>
        <div className="h-4 w-12 rounded bg-gray-300"></div>
        <div className="flex-1 h-4 rounded bg-gray-300"></div>
        <div className="h-4 w-20 rounded bg-gray-300"></div>
        <div className="h-4 w-20 rounded bg-gray-300"></div>
        <div className="h-4 w-20 rounded bg-gray-300"></div>
        <div className="h-4 w-24 rounded bg-gray-300"></div>
        <div className="h-4 w-24 rounded bg-gray-300"></div>
    </div>
);


export const SkeletonLoader: React.FC = () => {
    return (
        <div className="mt-8 animate-pulse">
            {/* Skeleton for StatsCards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-gray-200 p-6 rounded-xl h-32"></div>
                <div className="bg-gray-200 p-6 rounded-xl h-32"></div>
                <div className="bg-gray-200 p-6 rounded-xl h-32"></div>
                <div className="bg-gray-200 p-6 rounded-xl h-32"></div>
            </div>

            {/* Skeleton for Table */}
            <div className="mt-8">
                <div className="flex justify-between items-center mb-4">
                    <div className="h-8 w-1/3 bg-gray-200 rounded"></div>
                    <div className="h-10 w-1/2 bg-gray-200 rounded hidden md:block"></div>
                </div>
                <div className="overflow-x-auto bg-white rounded-xl shadow-lg border border-gray-200">
                    {/* Header row skeleton */}
                    <div className="flex items-center space-x-4 p-4 bg-gray-50 border-b border-gray-200">
                        <div className="h-4 w-16 rounded bg-gray-300"></div>
                        <div className="h-4 w-12 rounded bg-gray-300"></div>
                        <div className="flex-1 h-4 rounded bg-gray-300"></div>
                        <div className="h-4 w-20 rounded bg-gray-300"></div>
                        <div className="h-4 w-20 rounded bg-gray-300"></div>
                        <div className="h-4 w-20 rounded bg-gray-300"></div>
                        <div className="h-4 w-24 rounded bg-gray-300"></div>
                        <div className="h-4 w-24 rounded bg-gray-300"></div>
                    </div>
                    <div>
                        {Array.from({ length: 10 }).map((_, index) => (
                            <SkeletonRow key={index} />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};