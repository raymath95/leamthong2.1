import React from 'react';
import type { ShopData, ComparisonPeriod } from '../types';
import { GrowthUpIcon } from './icons/GrowthUpIcon';
import { GrowthDownIcon } from './icons/GrowthDownIcon';

interface SalesTableProps {
    data: ShopData[];
    comparisonData: ShopData[];
    comparisonPeriod: ComparisonPeriod;
}

const COMPARISON_LABELS: Record<ComparisonPeriod, string> = {
    previousMonth: 'เปลี่ยนแปลง (เดือนก่อน)',
    last3Months: 'เทียบเฉลี่ย 3 เดือน',
    last6Months: 'เทียบเฉลี่ย 6 เดือน',
    sameMonthLastYear: 'เทียบปีก่อน',
};

export const SalesTable: React.FC<SalesTableProps> = ({ data, comparisonData, comparisonPeriod }) => {
    if (data.length === 0) {
        return null;
    }
    
    // Calculate average sales to use as a dynamic threshold for conditional formatting.
    const totalSalesSum = data.reduce((sum, item) => sum + (item.totalSales || 0), 0);
    const averageSales = data.length > 0 ? totalSalesSum / data.length : 0;

    const comparisonLabel = COMPARISON_LABELS[comparisonPeriod] || 'เปลี่ยนแปลง';

    return (
        <div className="overflow-x-auto bg-white rounded-xl shadow-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">อันดับ</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">เขต</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">ชื่อร้าน</th>
                        <th scope="col" className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase tracking-wider">ยอดปุ๋ยสูตร (ตัน)</th>
                        <th scope="col" className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase tracking-wider">ยอดแม่ปุ๋ย (ตัน)</th>
                        <th scope="col" className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase tracking-wider">แม่ปุ๋ย ÷ 5 (ตัน)</th>
                        <th scope="col" className="px-6 py-3 text-right text-xs font-bold text-green-700 uppercase tracking-wider">ยอดรวม (ตัน)</th>
                        <th scope="col" className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase tracking-wider">{comparisonLabel} (ตัน / %)</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {data.map((item, index) => {
                        const previousShopData = comparisonData.find(s => s.shopName === item.shopName && s.region === item.region);
                        const previousSales = previousShopData?.totalSales;
                        
                        let growthIndicator = <span className="text-gray-500">-</span>;
                        let growthCellClasses = "px-6 py-4 whitespace-nowrap text-sm text-right transition-colors duration-300";

                        if (previousSales !== undefined && previousSales !== null) {
                            const difference = (item.totalSales || 0) - previousSales;
                            
                            if (previousSales === 0 && difference > 0) {
                                growthCellClasses += " bg-green-50";
                                growthIndicator = (
                                    <div className="flex flex-col items-end">
                                        <span className="flex items-center text-green-600 font-semibold">
                                            <GrowthUpIcon />
                                            {difference.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </span>
                                        <span className="text-xs text-green-500 font-bold">
                                            NEW
                                        </span>
                                    </div>
                                );
                            } else if (difference > 0) {
                                const percentageChange = (difference / previousSales) * 100;
                                growthCellClasses += " bg-green-50";
                                growthIndicator = (
                                    <div className="flex flex-col items-end">
                                        <span className="flex items-center text-green-600 font-semibold">
                                            <GrowthUpIcon />
                                            {difference.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </span>
                                        <span className="text-xs text-green-500">
                                            {`+${percentageChange.toFixed(1)}%`}
                                        </span>
                                    </div>
                                );
                            } else if (difference < 0) {
                                const percentageChange = (previousSales !== 0) ? (difference / previousSales) * 100 : 0;
                                growthCellClasses += " bg-red-50";
                                growthIndicator = (
                                    <div className="flex flex-col items-end">
                                        <span className="flex items-center text-red-600 font-semibold">
                                            <GrowthDownIcon />
                                            {Math.abs(difference).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </span>
                                        <span className="text-xs text-red-500">
                                            {`${percentageChange.toFixed(1)}%`}
                                        </span>
                                    </div>
                                );
                            } else { // difference is 0
                                growthIndicator = <span className="text-gray-500">0.00</span>;
                            }
                        }

                        // Conditional formatting for totalSales cell
                        const currentTotalSales = item.totalSales || 0;
                        let totalSalesClasses = "px-6 py-4 whitespace-nowrap text-sm font-bold text-right transition-colors duration-300 ";
                        if (currentTotalSales > averageSales) {
                            // Highlight sales above average
                            totalSalesClasses += "bg-green-50 text-green-700";
                        } else if (currentTotalSales > 0 && currentTotalSales < averageSales / 2) {
                            // Highlight sales significantly below average (but not zero)
                            totalSalesClasses += "bg-red-50 text-red-700";
                        } else {
                            // Default styling for average-range sales
                            totalSalesClasses += "text-green-600";
                        }


                        return (
                            <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold ${index < 3 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                        {index + 1}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-medium">{item.region}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">{item.shopName}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">{(item.formulaFertilizer || 0).toLocaleString()}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">{(item.primaryFertilizer || 0).toLocaleString()}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">{(item.calculatedPrimaryFertilizer || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                <td className={totalSalesClasses}>
                                    {currentTotalSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </td>
                                <td className={growthCellClasses}>
                                    {growthIndicator}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};