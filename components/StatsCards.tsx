import React from 'react';
import { ShopData } from '../types';

interface StatsCardsProps {
  stats: {
    totalSales: number;
    topShop: ShopData | null;
    shopCount: number;
    totalFormulaFertilizer: number;
    averageSalesPerShop: number;
  };
}

const StatCard: React.FC<{ title: string; value: string; description?: string }> = ({ title, value, description }) => (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200">
        <h4 className="text-sm font-medium text-gray-500 uppercase">{title}</h4>
        <p className="text-3xl font-bold text-gray-800 mt-2">{value}</p>
        {description && <p className="text-sm text-gray-500 mt-1">{description}</p>}
    </div>
);


export const StatsCards: React.FC<StatsCardsProps> = ({ stats }) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard 
                title="ยอดขายรวม (ตัน)"
                value={(stats.totalSales || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                description={`ปุ๋ยสูตร: ${(stats.totalFormulaFertilizer || 0).toLocaleString()} ตัน | จาก ${stats.shopCount || 0} ร้าน`}
            />
            <StatCard 
                title="ร้านค้าอันดับ 1"
                value={stats.topShop?.shopName || '-'}
                description={stats.topShop ? `เขต ${stats.topShop.region} - ยอดรวม ${(stats.topShop.totalSales || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน` : ''}
            />
            <StatCard 
                title="ยอดขายเฉลี่ย / ร้าน"
                value={(stats.averageSalesPerShop || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                description="ค่าเฉลี่ยยอดขายรวมต่อร้านค้า"
            />
             <StatCard 
                title="จำนวนร้านค้า"
                value={(stats.shopCount || 0).toLocaleString()}
                description="ร้านค้าที่มีข้อมูลในเดือนนี้"
            />
        </div>
    );
};