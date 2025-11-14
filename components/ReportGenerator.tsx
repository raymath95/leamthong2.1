import React, { useMemo } from 'react';
import { ShopData, ComparisonPeriod } from '../types';

interface ReportGeneratorProps {
    currentData: ShopData[];
    comparisonData: ShopData[];
    year: string;
    month: string;
    comparisonPeriod: ComparisonPeriod;
}

const COMPARISON_LABELS: Record<ComparisonPeriod, string> = {
    previousMonth: 'เดือนก่อนหน้า',
    last3Months: 'เฉลี่ย 3 เดือน',
    last6Months: 'เฉลี่ย 6 เดือน',
    sameMonthLastYear: 'เดือนเดียวกันปีก่อน',
};

const StatCard: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
        <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">{title}</h4>
        <div className="mt-2">{children}</div>
    </div>
);


export const ReportGenerator: React.FC<ReportGeneratorProps> = ({ currentData, comparisonData, year, month, comparisonPeriod }) => {
    
    const { summaryData, totals, bestPerforming, mostImproved } = useMemo(() => {
        const regionData = new Map<number, { currentSales: number, prevSales: number }>();

        // Initialize all 12 regions
        for (let i = 1; i <= 12; i++) {
            regionData.set(i, { currentSales: 0, prevSales: 0 });
        }

        // Aggregate current month sales
        for (const item of currentData) {
            const region = regionData.get(item.region);
            if (region) {
                region.currentSales += item.totalSales;
            }
        }

        // Aggregate comparison data sales
        const comparisonRegionTotals = new Map<number, number>();
        for (const item of comparisonData) {
            const currentTotal = comparisonRegionTotals.get(item.region) || 0;
            comparisonRegionTotals.set(item.region, currentTotal + item.totalSales);
        }

        for (const [regionNum, total] of comparisonRegionTotals.entries()) {
            const region = regionData.get(regionNum);
            if (region) {
                region.prevSales = total;
            }
        }
        
        const summaryData = Array.from(regionData.entries()).map(([region, sales]) => {
            const difference = sales.currentSales - sales.prevSales;
            let percentageChange: number | null = null;
            if (sales.prevSales !== 0) {
                percentageChange = (difference / sales.prevSales) * 100;
            } else if (sales.currentSales > 0) {
                percentageChange = Infinity; // Representing new sales from zero
            }

            return {
                region,
                currentSales: sales.currentSales,
                prevSales: sales.prevSales,
                difference,
                percentageChange
            };
        });

        const totalCurrentSales = summaryData.reduce((sum, item) => sum + item.currentSales, 0);
        const totalPrevSales = summaryData.reduce((sum, item) => sum + item.prevSales, 0);
        const overallDifference = totalCurrentSales - totalPrevSales;
        const overallPercentageChange = totalPrevSales !== 0 ? (overallDifference / totalPrevSales) * 100 : (totalCurrentSales > 0 ? Infinity : null);

        const hasData = summaryData.some(d => d.currentSales > 0);

        const bestPerforming = hasData ? summaryData.reduce(
            (best, current) => (current.currentSales > best.currentSales ? current : best),
            { region: 0, currentSales: -1, prevSales: 0, difference: 0, percentageChange: null }
        ) : null;
        
        const mostImproved = hasData ? summaryData.reduce((best, current) => {
            const bestChange = best.percentageChange ?? -Infinity;
            const currentChange = current.percentageChange ?? -Infinity;
            return currentChange > bestChange ? current : best;
        }, { region: 0, currentSales: 0, prevSales: 0, difference: 0, percentageChange: -Infinity }) : null;

        return {
            summaryData,
            totals: { totalCurrentSales, totalPrevSales, overallDifference, overallPercentageChange },
            bestPerforming,
            mostImproved
        };
    }, [currentData, comparisonData]);

    return (
        <div style={{ width: '210mm', minHeight: '297mm', fontFamily: "'IBM Plex Sans Thai', sans-serif" }} className="p-10 bg-white text-gray-800">
            <style>
                {`
                body {
                    font-family: 'IBM Plex Sans Thai', sans-serif;
                }
                .report-table th, .report-table td { 
                    padding: 10px 14px; 
                    border: 1px solid #e2e8f0; 
                    text-align: left;
                    vertical-align: middle;
                }
                .report-table th { 
                    background-color: #f1f5f9; 
                    font-weight: 600;
                }
                .text-right { text-align: right; }
                `}
            </style>
            <header className="mb-8 text-center border-b border-gray-300 pb-4">
                <h1 className="text-3xl font-bold text-green-700">สรุปยอดขายปุ๋ย YVP</h1>
                <h2 className="text-xl font-semibold text-gray-600 mt-2">ประจำเดือน {month} ปี {year}</h2>
            </header>

            <main>
                <h3 className="text-xl font-bold mb-4">สรุปภาพรวม</h3>
                <div className="grid grid-cols-2 gap-4 mb-8">
                    <StatCard title="ยอดขายรวมเดือนนี้ (ตัน)">
                        <p className="text-3xl font-bold text-green-700">{totals.totalCurrentSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                    </StatCard>
                    <StatCard title="การเติบโตโดยรวม">
                        <p className={`text-3xl font-bold ${totals.overallDifference >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {totals.overallDifference.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'always' })}
                        </p>
                        <p className={`text-sm font-semibold mt-1 ${totals.overallPercentageChange && totals.overallPercentageChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {totals.overallPercentageChange === null ? '-' :
                            totals.overallPercentageChange === Infinity ? 'ยอดขายใหม่' :
                            `${totals.overallPercentageChange > 0 ? '+' : ''}${totals.overallPercentageChange.toFixed(1)}%`}
                            <span className="text-gray-500 font-normal ml-1">เทียบกับ {COMPARISON_LABELS[comparisonPeriod]}</span>
                        </p>
                    </StatCard>
                    <StatCard title="เขตที่มียอดขายสูงสุด">
                        {bestPerforming && bestPerforming.currentSales > 0 ? (
                            <>
                                <p className="text-2xl font-bold text-gray-800">เขต {bestPerforming.region}</p>
                                <p className="text-sm text-gray-600">{bestPerforming.currentSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน</p>
                            </>
                        ) : <p className="text-gray-500">-</p>}
                    </StatCard>
                    <StatCard title="เขตที่มีการเติบโตสูงสุด">
                        {mostImproved && mostImproved.percentageChange !== -Infinity ? (
                            <>
                                <p className="text-2xl font-bold text-gray-800">เขต {mostImproved.region}</p>
                                <p className={`text-sm font-semibold ${mostImproved.percentageChange && mostImproved.percentageChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                    {mostImproved.percentageChange === null ? '-' :
                                    mostImproved.percentageChange === Infinity ? 'ยอดขายใหม่' :
                                    `${mostImproved.percentageChange > 0 ? '+' : ''}${mostImproved.percentageChange.toFixed(1)}%`}
                                </p>
                            </>
                        ) : <p className="text-gray-500">-</p>}
                    </StatCard>
                </div>
                
                <h3 className="text-xl font-bold mb-2">ยอดขายรวมแยกตามเขต</h3>
                <p className="mb-4 text-sm text-gray-600">
                    เปรียบเทียบกับ: <span className="font-semibold">{COMPARISON_LABELS[comparisonPeriod]}</span>
                </p>
                <table className="w-full border-collapse text-sm report-table">
                    <thead>
                        <tr>
                            <th>เขต</th>
                            <th className="text-right">ยอดขายรวม (ตัน)</th>
                            <th className="text-right">ยอดขายเปรียบเทียบ (ตัน)</th>
                            <th className="text-right">เปลี่ยนแปลง (ตัน)</th>
                            <th className="text-right">% เปลี่ยนแปลง</th>
                        </tr>
                    </thead>
                    <tbody>
                        {summaryData.map(item => (
                            <tr key={item.region} className="even:bg-gray-50">
                                <td className="font-semibold">{item.region}</td>
                                <td className="text-right font-bold text-green-700">{item.currentSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                <td className="text-right text-gray-600">{item.prevSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                <td className={`text-right font-semibold ${item.difference > 0 ? 'text-green-600' : item.difference < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                                    {item.difference.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'always' })}
                                </td>
                                <td className={`text-right font-semibold ${item.percentageChange && item.percentageChange > 0 ? 'text-green-600' : item.percentageChange && item.percentageChange < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                                    {item.percentageChange === null ? '-' :
                                     item.percentageChange === Infinity ? 'NEW' :
                                     `${item.percentageChange > 0 ? '+' : ''}${item.percentageChange.toFixed(1)}%`}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr className="bg-gray-200 font-bold text-base">
                            <td>รวมทั้งหมด</td>
                            <td className="text-right">{totals.totalCurrentSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                            <td className="text-right">{totals.totalPrevSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                            <td colSpan={2}></td>
                        </tr>
                    </tfoot>
                </table>
            </main>
            <footer className="text-center text-xs text-gray-400 mt-8 pt-4 border-t border-gray-300">
                รายงานสร้างเมื่อ {new Date().toLocaleString('th-TH', { dateStyle: 'long', timeStyle: 'short' })}
            </footer>
        </div>
    );
};
