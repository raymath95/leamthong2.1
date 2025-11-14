import React, { useMemo, useState } from 'react';
import { AllSalesData } from '../types';
import { MONTHS } from '../constants';
import { GrowthUpIcon } from './icons/GrowthUpIcon';
import { GrowthDownIcon } from './icons/GrowthDownIcon';
import { Sparkline } from './Sparkline';
import { CloseIcon } from './icons/CloseIcon';

interface Top10AnalysisProps {
    allData: AllSalesData;
    currentYear: string;
    currentMonth: string;
    onClose: () => void;
}

const GrowthIndicator: React.FC<{ value: number }> = ({ value }) => {
    if (value > 0) {
        return <span className="flex items-center text-green-600 font-semibold"><GrowthUpIcon /> {value.toFixed(2)}%</span>;
    }
    if (value < 0) {
        return <span className="flex items-center text-red-600 font-semibold"><GrowthDownIcon /> {Math.abs(value).toFixed(2)}%</span>;
    }
    return <span className="text-gray-500">-</span>;
};


export const Top10Analysis: React.FC<Top10AnalysisProps> = ({ allData, currentYear, currentMonth, onClose }) => {
    const [searchTerm, setSearchTerm] = useState('');

    const analysisData = useMemo(() => {
        const currentData = allData[currentYear]?.[currentMonth] || [];
        if (currentData.length === 0) return [];
        
        const sortedCurrent = [...currentData].sort((a, b) => (b.totalSales || 0) - (a.totalSales || 0));
        const top10Shops = sortedCurrent.slice(0, 10);
        const topSale = sortedCurrent[0]?.totalSales || 0;

        const chronologicalMonths = Object.keys(allData)
            .sort((a, b) => parseInt(a) - parseInt(b))
            .flatMap(year => 
                MONTHS
                    .filter(month => allData[year]?.[month])
                    .map(month => ({ year, month }))
            );

        return top10Shops.map((shop, index) => {
            const history = chronologicalMonths.map(({ year, month }) => {
                const monthData = allData[year]?.[month]?.find(s => s.shopName === shop.shopName && s.region === shop.region);
                return { 
                    sales: monthData?.totalSales ?? null 
                };
            });

            const shopTotalSales = shop.totalSales || 0;
            const diffFromTop = topSale - shopTotalSales;
            
            const sparklineData = history
                .slice(-6)
                .map(h => h.sales)
                .filter((s): s is number => s !== null && s !== undefined);

            const currentIndex = chronologicalMonths.findIndex(m => m.year === currentYear && m.month === currentMonth);
            
            const previousMonthData = currentIndex > 0
                ? allData[chronologicalMonths[currentIndex - 1].year]?.[chronologicalMonths[currentIndex - 1].month]?.find(s => s.shopName === shop.shopName && s.region === shop.region)
                : undefined;
            const previousMonthSales = previousMonthData?.totalSales ?? null;
            
            let growthVsPreviousMonth: number | null = null;
            if (previousMonthSales !== null && previousMonthSales > 0) {
                growthVsPreviousMonth = ((shopTotalSales - previousMonthSales) / previousMonthSales) * 100;
            }

            return {
                ...shop,
                rank: index + 1,
                diffFromTop,
                sparklineData,
                previousMonthSales,
                growthVsPreviousMonth
            };
        });
    }, [allData, currentYear, currentMonth]);

    const filteredAnalysisData = useMemo(() => {
        if (!searchTerm) {
            return analysisData;
        }
        return analysisData.filter(shop =>
            shop.shopName.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [analysisData, searchTerm]);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div role="dialog" aria-modal="true" aria-labelledby="analysis-title" className="bg-gray-50 rounded-2xl shadow-2xl w-full max-w-7xl h-full max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <header className="p-6 border-b border-gray-200 flex justify-between items-center bg-white rounded-t-2xl sticky top-0 z-10">
                    <div className="flex-grow">
                        <h2 id="analysis-title" className="text-2xl font-bold text-gray-800">วิเคราะห์ 10 อันดับแรก - {currentMonth} {currentYear}</h2>
                    </div>
                    <div className="relative">
                        <input type="text" placeholder="ค้นหาชื่อร้าน..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="border border-gray-300 rounded-lg py-2 px-4 w-64 transition focus:ring-2 focus:ring-green-500 focus:border-green-500" />
                    </div>
                    <button onClick={onClose} className="p-2 rounded-full text-gray-500 bg-gray-100 hover:bg-gray-200 hover:text-gray-700 transition" aria-label="Close analysis">
                        <CloseIcon />
                    </button>
                </header>
                <main className="p-6 overflow-y-auto flex-grow">
                    {analysisData.length > 0 ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {filteredAnalysisData.map(shop => (
                            <div key={shop.id} className="bg-white border border-gray-200 rounded-xl p-6 shadow-lg transition-transform hover:scale-[1.02] hover:shadow-xl flex flex-col justify-between animate-fade-in-right">
                                <div>
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className={`flex items-center justify-center w-10 h-10 rounded-full font-bold text-lg ${shop.rank <= 3 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                            {shop.rank}
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-bold text-gray-800">{shop.shopName}</h3>
                                            <p className="text-sm text-gray-500">เขต {shop.region}</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                                        <div>
                                            <p className="text-sm text-gray-500">ยอดขายเดือนนี้</p>
                                            <p className="text-4xl font-extrabold text-green-600">{(shop.totalSales || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                            <p className="text-sm text-gray-500">ตัน</p>

                                            {shop.growthVsPreviousMonth !== null && (
                                                <div className="mt-3 text-sm">
                                                    <GrowthIndicator value={shop.growthVsPreviousMonth} />
                                                    <span className="text-gray-500 ml-1">เทียบกับเดือนก่อนหน้า ({(shop.previousMonthSales || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน)</span>
                                                </div>
                                            )}
                                        </div>
                                        
                                        <div className="text-left md:text-right">
                                            <p className="text-sm font-medium text-gray-600 mb-2">แนวโน้ม 6 เดือนล่าสุด</p>
                                            {shop.sparklineData && shop.sparklineData.length > 1 ? (
                                                <Sparkline data={shop.sparklineData} width={200} height={50} />
                                            ) : (
                                                <div className="h-[50px] flex items-center justify-end text-sm text-gray-400">
                                                    ข้อมูลไม่เพียงพอ
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="mt-4 pt-4 border-t border-gray-200">
                                     <p className="text-sm text-gray-600">
                                            ห่างจากอันดับ 1: <span className="font-semibold text-red-600">{(shop.diffFromTop || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน</span>
                                        </p>
                                </div>
                            </div>
                        ))}
                        {filteredAnalysisData.length === 0 && (
                            <div className="lg:col-span-2 text-center py-10 text-gray-500">
                                <p className="text-lg">ไม่พบร้านค้าที่ตรงกับ "{searchTerm}"</p>
                            </div>
                        )}
                    </div>
                    ) : (
                        <div className="text-center py-10 text-gray-500">
                            ไม่มีข้อมูลเพียงพอสำหรับการวิเคราะห์
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
};