

import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { FileUpload } from './components/FileUpload';
import { SalesTable } from './components/SalesTable';
import { Top10Analysis } from './components/Top10Analysis';
import { Header } from './components/Header';
import { Notifications } from './components/Notification';
import { AllSalesData, ShopData, SortOrder, ComparisonPeriod, Notification as NotificationType } from './types';
import { extractDataFromFile } from './services/geminiService';
import { MONTHS } from './constants';
import { StatsCards } from './components/StatsCards';
import { CsvIcon } from './components/icons/CsvIcon';
import { SkeletonLoader } from './components/SkeletonLoader';
import { saveDataToSheet, GOOGLE_SHEET_URL, loadDataFromSheet } from './services/googleSheetService';
import { SheetIcon } from './components/icons/SheetIcon';
import { SpinnerIcon } from './components/icons/SpinnerIcon';
import { ConfirmationDialog } from './components/ConfirmationDialog';
import { ChartIcon } from './components/icons/ChartIcon';
import { CloudDownloadIcon } from './components/icons/CloudDownloadIcon';
import { LoadDataModal } from './components/LoadDataModal';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { ReportGenerator } from './components/ReportGenerator';
import { PdfIcon } from './components/icons/PdfIcon';


const App: React.FC = () => {
    const [allSalesData, setAllSalesData] = useState<AllSalesData>({});
    const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());
    const [selectedMonth, setSelectedMonth] = useState<string>(MONTHS[new Date().getMonth()]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isSavingToSheet, setIsSavingToSheet] = useState<boolean>(false);
    const [isFetchingFromSheet, setIsFetchingFromSheet] = useState<boolean>(false);
    const [loadingMessage, setLoadingMessage] = useState<string>('');
    const [notifications, setNotifications] = useState<NotificationType[]>([]);
    const [showTop10, setShowTop10] = useState<boolean>(false);
    const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
    const [selectedRegion, setSelectedRegion] = useState<number | null>(null);
    const [comparisonPeriod, setComparisonPeriod] = useState<ComparisonPeriod>('previousMonth');
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [confirmation, setConfirmation] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        onOverwrite: () => void;
        onMerge: () => void;
        onClose: () => void;
    } | null>(null);
    const [isLoadModalOpen, setIsLoadModalOpen] = useState<boolean>(false);
    const [availableMonths, setAvailableMonths] = useState<Record<string, string[]>>({});
    const [fetchedSheetData, setFetchedSheetData] = useState<AllSalesData | null>(null);
    const [isGeneratingReport, setIsGeneratingReport] = useState<boolean>(false);
    const reportComponentRef = useRef<HTMLDivElement>(null);

    const handleCloseNotification = (id: number) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    const showNotification = useCallback((message: string, type: 'success' | 'error' | 'warning') => {
        const id = Date.now() + Math.random();
        const newNotification = { id, message, type };
        
        setNotifications(prev => [...prev, newNotification].slice(-5));
        
        setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== id));
        }, 8000);
    }, []);
    
    const handleFileUpload = async (file: File) => {
        setIsLoading(true);
        setLoadingMessage('กำลังเริ่มต้น...');
        try {
            const extractedData = await extractDataFromFile(file, setLoadingMessage);
            
            if (!extractedData || extractedData.length === 0) {
                throw new Error("ไม่สามารถดึงข้อมูลจากไฟล์ได้ หรือไฟล์ไม่มีข้อมูล");
            }
            
            extractedData.sort((a, b) => a.region - b.region);

            const duplicatesInFile = new Map<string, string[]>();
            const seenInFile = new Set<string>();

            for (const item of extractedData) {
                const key = `${item.region}-${item.shopName.trim()}`;
                if (seenInFile.has(key)) {
                    if (!duplicatesInFile.has(key)) {
                        duplicatesInFile.set(key, [item.shopName.trim()]);
                    }
                } else {
                    seenInFile.add(key);
                }
            }

            if (duplicatesInFile.size > 0) {
                const duplicateShopNames = Array.from(duplicatesInFile.values()).flat();
                const uniqueNames = [...new Set(duplicateShopNames)];
                showNotification(`คำเตือน: พบร้านค้าซ้ำในไฟล์ที่อัพโหลด: ${uniqueNames.join(', ')}`, 'warning');
            }

            setLoadingMessage('กำลังจัดรูปแบบข้อมูล...');
            const processedData: ShopData[] = extractedData.map((item, index) => {
                const calculatedPrimary = item.primaryFertilizer / 5;
                return {
                    id: `${selectedYear}-${selectedMonth}-${item.region}-${item.shopName.trim()}-${index}`,
                    shopName: item.shopName.trim(),
                    region: item.region,
                    formulaFertilizer: item.formulaFertilizer,
                    primaryFertilizer: item.primaryFertilizer,
                    calculatedPrimaryFertilizer: calculatedPrimary,
                    totalSales: item.formulaFertilizer + calculatedPrimary,
                };
            });

            const existingData = allSalesData[selectedYear]?.[selectedMonth] || [];
            
            if (existingData.length > 0) {
                const existingShops = new Map(existingData.map(s => [`${s.region}-${s.shopName.trim()}`, s]));
                const duplicateShops = processedData.filter(s => existingShops.has(`${s.region}-${s.shopName.trim()}`));

                if (duplicateShops.length > 0) {
                    setConfirmation({
                        isOpen: true,
                        title: 'ตรวจพบข้อมูลซ้ำ',
                        message: `ตรวจพบร้านค้า ${duplicateShops.length} ร้านที่มียอดขายอยู่แล้วในเดือน ${selectedMonth} ปี ${selectedYear}.\n\nคุณต้องการเขียนทับข้อมูลเดิม หรือรวมยอดขายเข้าด้วยกัน?\n\nรายชื่อร้านค้าที่ซ้ำ:\n- ${duplicateShops.map(s => s.shopName).join('\n- ')}`,
                        onOverwrite: () => {
                            setAllSalesData(prevData => ({
                                ...prevData,
                                [selectedYear]: { ...(prevData[selectedYear] || {}), [selectedMonth]: processedData }
                            }));
                            setConfirmation(null);
                            showNotification('เขียนทับข้อมูลเดิมเรียบร้อยแล้ว!', 'success');
                            setIsLoading(false);
                            setLoadingMessage('');
                        },
                        onMerge: () => {
                            // FIX: Explicitly type `mergedDataMap` to resolve type inference issues with `existingShop`.
                            const mergedDataMap: Map<string, ShopData> = new Map(existingData.map(s => [`${s.region}-${s.shopName.trim()}`, { ...s }]));
                            processedData.forEach(newShop => {
                                const key = `${newShop.region}-${newShop.shopName.trim()}`;
                                const existingShop = mergedDataMap.get(key);
                                if (existingShop) {
                                    existingShop.formulaFertilizer += newShop.formulaFertilizer;
                                    existingShop.primaryFertilizer += newShop.primaryFertilizer;
                                    const calculatedPrimary = existingShop.primaryFertilizer / 5;
                                    existingShop.calculatedPrimaryFertilizer = calculatedPrimary;
                                    existingShop.totalSales = existingShop.formulaFertilizer + calculatedPrimary;
                                } else {
                                    mergedDataMap.set(key, newShop);
                                }
                            });
                            const mergedData = Array.from(mergedDataMap.values());
                            setAllSalesData(prevData => ({
                                ...prevData,
                                [selectedYear]: { ...(prevData[selectedYear] || {}), [selectedMonth]: mergedData }
                            }));
                            setConfirmation(null);
                            showNotification('รวมข้อมูลเรียบร้อยแล้ว!', 'success');
                            setIsLoading(false);
                            setLoadingMessage('');
                        },
                        onClose: () => {
                            setConfirmation(null);
                            setIsLoading(false);
                            setLoadingMessage('');
                            showNotification('การอัพโหลดถูกยกเลิก', 'warning');
                        }
                    });
                    return;
                }
            }

            setAllSalesData(prevData => ({
                ...prevData,
                [selectedYear]: { ...(prevData[selectedYear] || {}), [selectedMonth]: processedData }
            }));
            
            setSelectedRegion(null);
            showNotification('อัพโหลดและประมวลผลข้อมูลเรียบร้อยแล้ว!', 'success');
            setIsLoading(false);
            setLoadingMessage('');
        } catch (error) {
            console.error("File processing error:", error);
            const errorMessage = error instanceof Error ? error.message : "เกิดข้อผิดพลาดที่ไม่รู้จัก";
            showNotification(`เกิดข้อผิดพลาด: ${errorMessage}`, 'error');
            setIsLoading(false);
            setLoadingMessage('');
        }
    };
    
    const handleSort = () => {
        setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    };
    
    const handleRegionChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        const value = event.target.value;
        setSelectedRegion(value === 'all' ? null : parseInt(value, 10));
    };

    const handleComparisonPeriodChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        setComparisonPeriod(event.target.value as ComparisonPeriod);
    };

    const currentMonthData = useMemo(() => {
        let data = allSalesData[selectedYear]?.[selectedMonth] || [];

        if (selectedRegion !== null) {
            data = data.filter(item => item.region === selectedRegion);
        }

        if (searchTerm) {
            data = data.filter(item =>
                item.shopName.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        return [...data].sort((a, b) => {
            if (sortOrder === 'asc') {
                return a.totalSales - b.totalSales;
            }
            return b.totalSales - a.totalSales;
        });
    }, [allSalesData, selectedYear, selectedMonth, sortOrder, selectedRegion, searchTerm]);

    const comparisonData = useMemo(() => {
        const getPastMonths = (count: number) => {
            const months = [];
            let currentMonthIndex = MONTHS.indexOf(selectedMonth);
            let currentYear = parseInt(selectedYear, 10);
    
            for (let i = 0; i < count; i++) {
                if (currentMonthIndex === 0) {
                    currentMonthIndex = 11;
                    currentYear--;
                } else {
                    currentMonthIndex--;
                }
                months.push({ year: currentYear.toString(), month: MONTHS[currentMonthIndex] });
            }
            return months;
        };
    
        switch (comparisonPeriod) {
            case 'previousMonth': {
                const [prev] = getPastMonths(1);
                if (!prev) return [];
                return allSalesData[prev.year]?.[prev.month] || [];
            }
            case 'sameMonthLastYear': {
                const prevYear = (parseInt(selectedYear, 10) - 1).toString();
                return allSalesData[prevYear]?.[selectedMonth] || [];
            }
            case 'last3Months':
            case 'last6Months': {
                const monthCount = comparisonPeriod === 'last3Months' ? 3 : 6;
                const pastMonths = getPastMonths(monthCount);
                
                const historicalData: ShopData[] = pastMonths.flatMap(
                    ({ year, month }) => allSalesData[year]?.[month] || []
                );
    
                if (historicalData.length === 0) return [];
                
                const salesByShop = new Map<string, { total: number; count: number; shop: ShopData }>();
                for (const sale of historicalData) {
                    const key = `${sale.region}-${sale.shopName}`;
                    const existing = salesByShop.get(key);
                    if (existing) {
                        existing.total += sale.totalSales;
                        existing.count++;
                    } else {
                        salesByShop.set(key, { total: sale.totalSales, count: 1, shop: sale });
                    }
                }
    
                const averagedData: ShopData[] = [];
                for (const value of salesByShop.values()) {
                    averagedData.push({
                        ...value.shop,
                        totalSales: value.total / value.count,
                    });
                }
                return averagedData;
            }
            default:
                return [];
        }
    }, [allSalesData, selectedYear, selectedMonth, comparisonPeriod]);

    const stats = useMemo(() => {
        if (currentMonthData.length === 0) {
            return { totalSales: 0, topShop: null, shopCount: 0, totalFormulaFertilizer: 0, averageSalesPerShop: 0 };
        }
        const totalSales = currentMonthData.reduce((sum, item) => sum + item.totalSales, 0);
        const totalFormulaFertilizer = currentMonthData.reduce((sum, item) => sum + item.formulaFertilizer, 0);
        const topShop = currentMonthData[0];
        const shopCount = currentMonthData.length;
        const averageSalesPerShop = shopCount > 0 ? totalSales / shopCount : 0;
        return { totalSales, topShop, shopCount, totalFormulaFertilizer, averageSalesPerShop };
    }, [currentMonthData]);

    const hasDataForMonth = (allSalesData[selectedYear]?.[selectedMonth] || []).length > 0;

    const handleExportCSV = () => {
        if (currentMonthData.length === 0) {
            showNotification('ไม่มีข้อมูลให้ส่งออก', 'error');
            return;
        }

        const headers = [
            'อันดับ', 'เขต', 'ชื่อร้าน', 'ยอดปุ๋ยสูตร (ตัน)',
            'ยอดแม่ปุ๋ย (ตัน)', 'แม่ปุ๋ย ÷ 5 (ตัน)', 'ยอดรวม (ตัน)', 'เปลี่ยนแปลง (ตัน)'
        ];

        const escapeCsvCell = (cellData: any) => {
            const stringData = String(cellData);
            if (stringData.includes(',') || stringData.includes('"') || stringData.includes('\n')) {
                return `"${stringData.replace(/"/g, '""')}"`;
            }
            return stringData;
        };

        const rows = currentMonthData.map((item, index) => {
            const previousShopData = comparisonData.find(s => s.shopName === item.shopName && s.region === item.region);
            let difference = 'N/A';
            if (previousShopData?.totalSales !== undefined) {
                difference = (item.totalSales - previousShopData.totalSales).toFixed(2);
            }

            return [
                index + 1,
                item.region,
                item.shopName,
                item.formulaFertilizer,
                item.primaryFertilizer,
                item.calculatedPrimaryFertilizer.toFixed(2),
                item.totalSales.toFixed(2),
                difference
            ].map(escapeCsvCell).join(',');
        });

        const csvContent = "data:text/csv;charset=utf-8,\uFEFF"
            + headers.join(',') + '\n'
            + rows.join('\n');

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);

        const regionString = selectedRegion ? `Region_${selectedRegion}` : 'All_Regions';
        const timestamp = new Date().toISOString().slice(0, 10);
        link.setAttribute("download", `YVP_Sales_${selectedYear}_${selectedMonth}_${regionString}_${timestamp}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleSaveToGoogleSheet = async () => {
        if (currentMonthData.length === 0) {
            showNotification('ไม่มีข้อมูลให้บันทึก', 'error');
            return;
        }
        setIsSavingToSheet(true);
        try {
            const payload = {
                year: selectedYear,
                month: selectedMonth,
                data: currentMonthData,
            };
            await saveDataToSheet(payload);
            showNotification(`ส่งข้อมูลไปยัง Google Sheets แล้ว! ตรวจสอบได้ที่: ${GOOGLE_SHEET_URL}`, 'success');
        } catch (error) {
            console.error("Google Sheet save error:", error);
            const errorMessage = error instanceof Error ? error.message : "เกิดข้อผิดพลาดที่ไม่รู้จัก";
            showNotification(`เกิดข้อผิดพลาดในการส่งข้อมูล: ${errorMessage}`, 'error');
        } finally {
            setIsSavingToSheet(false);
        }
    };

    const openLoadDataModal = async () => {
        setIsFetchingFromSheet(true);
        setIsLoadModalOpen(true);
        try {
            const fetchedData = await loadDataFromSheet();
            
            const available: Record<string, string[]> = {};
            const sortedYears = Object.keys(fetchedData).sort((a, b) => parseInt(b) - parseInt(a));

            for (const year of sortedYears) {
                const sortedMonths = Object.keys(fetchedData[year]).sort((a, b) => MONTHS.indexOf(b) - MONTHS.indexOf(a));
                if (sortedMonths.length > 0) {
                    available[year] = sortedMonths;
                }
            }
            
            setAvailableMonths(available);
            setFetchedSheetData(fetchedData);
        } catch (error) {
            console.error("Google Sheet load error:", error);
            const errorMessage = error instanceof Error ? error.message : "เกิดข้อผิดพลาดที่ไม่รู้จัก";
            showNotification(`เกิดข้อผิดพลาดในการโหลดข้อมูล: ${errorMessage}`, 'error');
            setIsLoadModalOpen(false); // Close modal on error
        } finally {
            setIsFetchingFromSheet(false);
        }
    };

    const sanitizeMonthData = useCallback((monthData: any[], year: string, month: string): ShopData[] => {
        // Normalizes a string by removing all whitespace and making it lowercase.
        // This makes matching header names much more forgiving to variations in sheet data.
        const normalizeKey = (key: string) => (key || '').replace(/\s+/g, '').toLowerCase();
    
        return monthData
            .map((item: any, index: number): ShopData | null => {
                if (typeof item !== 'object' || item === null) return null;
    
                // Create a map of normalized item keys to their original keys.
                const normalizedItemKeys: Record<string, string> = {};
                for (const key in item) {
                    if (Object.prototype.hasOwnProperty.call(item, key)) {
                        normalizedItemKeys[normalizeKey(key)] = key;
                    }
                }
        
                const findValue = (possibleKeys: string[]) => {
                    for (const pKey of possibleKeys) {
                        const normalizedPKey = normalizeKey(pKey);
                        const originalItemKey = normalizedItemKeys[normalizedPKey];
                        if (originalItemKey) {
                            const value = item[originalItemKey];
                            if (value !== undefined && value !== null && String(value).trim() !== '') {
                                return value;
                            }
                        }
                    }
                    return undefined;
                };
        
                const region = parseInt(String(findValue(['region', 'เขต'])), 10) || 0;
                const shopName = String(findValue(['shopName', 'ชื่อร้าน']) || 'Unknown Shop').trim();
                
                const formulaFertilizer = parseFloat(String(findValue([
                    'formulaFertilizer',
                    'ยอดปุ๋ยสูตร(ตัน)',
                    'ยอดปุ๋ยสูตร (ตัน)',
                    'ยอดสะสมปุ๋ยสูตร',
                    'ยอดสะสมปุ๋ยสูตร(ตัน)',
                    'ยอดสะสมปุ๋ยสูตร (ตัน)',
                    'ยอดปุ๋ยสูตร',
                ]))) || 0;
                
                const primaryFertilizer = parseFloat(String(findValue([
                    'primaryFertilizer',
                    'ยอดแม่ปุ๋ย(ตัน)',
                    'ยอดแม่ปุ๋ย (ตัน)',
                    'ยอดสะสมแม่ปุ๋ย',
                    'ยอดสะสมแม่ปุ๋ย(ตัน)',
                    'ยอดสะสมแม่ปุ๋ย (ตัน)',
                    'ยอดแม่ปุ๋ย',
                ]))) || 0;
        
                const calculatedPrimary = primaryFertilizer / 5;
                const totalSales = formulaFertilizer + calculatedPrimary;
                
                const id = String(findValue(['id']) || `${year}-${month}-${region}-${shopName.replace(/\s/g, '')}-${index}`);
        
                return {
                    id,
                    shopName,
                    region,
                    formulaFertilizer,
                    primaryFertilizer,
                    calculatedPrimaryFertilizer: calculatedPrimary,
                    totalSales,
                };
            })
            .filter((item): item is ShopData => item !== null);
    }, []);

    const handleLoadAllFromSheet = useCallback(() => {
        if (!fetchedSheetData) {
            showNotification('เกิดข้อผิดพลาด: ไม่พบข้อมูลที่ดึงมา', 'error');
            return;
        }
    
        const sanitizedFullData: AllSalesData = {};
    
        for (const year of Object.keys(fetchedSheetData)) {
            sanitizedFullData[year] = {};
            for (const month of Object.keys(fetchedSheetData[year])) {
                const monthData = fetchedSheetData[year][month];
                sanitizedFullData[year][month] = sanitizeMonthData(monthData, year, month);
            }
        }
        
        setAllSalesData(prevData => {
            const newData = JSON.parse(JSON.stringify(prevData));
            for (const year in sanitizedFullData) {
                if (!newData[year]) {
                    newData[year] = {};
                }
                for (const month in sanitizedFullData[year]) {
                    newData[year][month] = sanitizedFullData[year][month];
                }
            }
            return newData;
        });
    
        setIsLoadModalOpen(false);
        setFetchedSheetData(null);
        setAvailableMonths({});
        showNotification(`โหลดข้อมูลทั้งหมดจาก Google Sheet สำเร็จ!`, 'success');
    }, [fetchedSheetData, sanitizeMonthData, showNotification]);

    const handleSelectMonthToLoad = useCallback((year: string, month: string) => {
        if (!fetchedSheetData) {
            showNotification('เกิดข้อผิดพลาด: ไม่พบข้อมูลที่ดึงมา', 'error');
            return;
        }

        const monthData = fetchedSheetData[year]?.[month] || [];
        const sanitizedMonthData = sanitizeMonthData(monthData, year, month);

        setAllSalesData(prevData => ({
            ...prevData,
            [year]: {
                ...(prevData[year] || {}),
                [month]: sanitizedMonthData,
            },
        }));

        setSelectedYear(year);
        setSelectedMonth(month);
        
        setIsLoadModalOpen(false);
        setFetchedSheetData(null);
        setAvailableMonths({});
        showNotification(`โหลดข้อมูลสำหรับ ${month} ${year} สำเร็จ!`, 'success');
    }, [fetchedSheetData, sanitizeMonthData, showNotification]);

    const handleGenerateReport = () => {
        if (currentMonthData.length === 0) {
            showNotification('ไม่มีข้อมูลสำหรับสร้างรายงานสรุป', 'error');
            return;
        }
        setIsGeneratingReport(true);
    };

    useEffect(() => {
        if (isGeneratingReport && reportComponentRef.current) {
            html2canvas(reportComponentRef.current, { scale: 2 }).then((canvas) => {
                const imgData = canvas.toDataURL('image/png');
                const pdf = new jsPDF('p', 'mm', 'a4');
                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = pdf.internal.pageSize.getHeight();
                const imgWidth = pdfWidth - 20; // margin
                const imgHeight = (canvas.height * imgWidth) / canvas.width;

                pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, Math.min(imgHeight, pdfHeight - 20));
                pdf.save(`YVP_Summary_Report_${selectedYear}_${selectedMonth}.pdf`);
                
                showNotification('สร้าง PDF สรุปเรียบร้อยแล้ว!', 'success');
            }).catch(err => {
                console.error("Error generating PDF:", err);
                showNotification('เกิดข้อผิดพลาดในการสร้าง PDF', 'error');
            }).finally(() => {
                setIsGeneratingReport(false);
            });
        }
    }, [isGeneratingReport, selectedYear, selectedMonth, showNotification]);


    const isBusy = isLoading || isSavingToSheet || isFetchingFromSheet || isGeneratingReport;

    return (
        <div className="min-h-screen bg-gray-100 text-gray-800">
            <Notifications notifications={notifications} onClose={handleCloseNotification} />
            
            {confirmation?.isOpen && (
                <ConfirmationDialog
                    title={confirmation.title}
                    message={confirmation.message}
                    onConfirmOverwrite={confirmation.onOverwrite}
                    onConfirmMerge={confirmation.onMerge}
                    onClose={confirmation.onClose}
                />
            )}

            {isLoadModalOpen && (
                <LoadDataModal
                    isOpen={isLoadModalOpen}
                    onClose={() => setIsLoadModalOpen(false)}
                    availableMonths={availableMonths}
                    onLoadMonth={handleSelectMonthToLoad}
                    onLoadAll={handleLoadAllFromSheet}
                    isLoading={isFetchingFromSheet}
                />
            )}

            <Header />
            
            <main className="container mx-auto p-4 md:p-6 lg:p-8">
                <div>
                    <FileUpload 
                        onFileUpload={handleFileUpload}
                        setSelectedYear={setSelectedYear}
                        selectedYear={selectedYear}
                        setSelectedMonth={setSelectedMonth}
                        selectedMonth={selectedMonth}
                        isLoading={isLoading} // Only block file upload during file processing
                        loadingMessage={loadingMessage}
                    />
                </div>

                {isLoading ? (
                    <SkeletonLoader />
                ) : hasDataForMonth ? (
                    <div className="mt-8">
                         <div>
                             <StatsCards stats={stats} />
                         </div>
                        <div className="mt-8">
                            <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
                                <h2 className="text-2xl font-bold text-gray-700">
                                    {selectedRegion ? `ผลประกอบการเขต ${selectedRegion}` : 'ผลประกอบการทั้งหมด'}
                                    <span className="font-normal text-xl"> / ปี: {selectedYear} / เดือน: {selectedMonth}</span>
                                </h2>
                                <div className="flex items-center gap-4 flex-wrap justify-end">
                                     <div>
                                        <label htmlFor="shop-search" className="sr-only">ค้นหาชื่อร้าน</label>
                                        <input
                                            type="text"
                                            id="shop-search"
                                            placeholder="ค้นหาชื่อร้าน..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="bg-white border border-gray-300 text-gray-700 text-sm rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-150 ease-in-out py-2 px-3"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="region-filter" className="sr-only">กรองตามเขต</label>
                                        <select
                                            id="region-filter"
                                            value={selectedRegion === null ? 'all' : selectedRegion}
                                            onChange={handleRegionChange}
                                            className="bg-white border border-gray-300 text-gray-700 text-sm rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-150 ease-in-out py-2 px-3"
                                        >
                                            <option value="all">ทุกเขต</option>
                                            {[...Array(12).keys()].map(i => (
                                                <option key={i + 1} value={i + 1}>เขต {i + 1}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label htmlFor="comparison-period" className="sr-only">ช่วงเวลาเปรียบเทียบ</label>
                                        <select
                                            id="comparison-period"
                                            value={comparisonPeriod}
                                            onChange={handleComparisonPeriodChange}
                                            className="bg-white border border-gray-300 text-gray-700 text-sm rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-150 ease-in-out py-2 px-3"
                                        >
                                            <option value="previousMonth">เทียบเดือนก่อนหน้า</option>
                                            <option value="last3Months">เทียบค่าเฉลี่ย 3 เดือน</option>
                                            <option value="last6Months">เทียบค่าเฉลี่ย 6 เดือน</option>
                                            <option value="sameMonthLastYear">เทียบเดือนเดียวกันของปีก่อน</option>
                                        </select>
                                    </div>
                                    <button
                                        onClick={() => setShowTop10(true)}
                                        disabled={isBusy}
                                        className="bg-green-600 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-75 transition duration-300 ease-in-out flex items-center disabled:bg-gray-400 disabled:cursor-not-allowed"
                                    >
                                        <ChartIcon />
                                        วิเคราะห์ 10 อันดับแรก
                                    </button>
                                    <button
                                        onClick={handleSort}
                                        disabled={isBusy}
                                        className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-75 transition duration-300 ease-in-out disabled:bg-gray-400 disabled:cursor-not-allowed"
                                    >
                                        {sortOrder === 'desc' ? '⇅ เรียงจากน้อยไปมาก' : '⇅ เรียงจากมากไปน้อย'}
                                    </button>
                                     <button
                                        onClick={openLoadDataModal}
                                        disabled={isBusy}
                                        title="โหลดข้อมูลจาก Google Sheets"
                                        className="bg-purple-600 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-75 transition duration-300 ease-in-out flex items-center disabled:bg-gray-400 disabled:cursor-not-allowed"
                                    >
                                        {isFetchingFromSheet ? <SpinnerIcon /> : <CloudDownloadIcon />}
                                        {isFetchingFromSheet ? 'กำลังโหลด...' : 'โหลดข้อมูล'}
                                    </button>
                                    <button
                                        onClick={handleSaveToGoogleSheet}
                                        disabled={isSavingToSheet || isBusy}
                                        title="Save data to Google Sheets"
                                        className="bg-emerald-600 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-opacity-75 transition duration-300 ease-in-out flex items-center disabled:bg-gray-400 disabled:cursor-not-allowed"
                                    >
                                        {isSavingToSheet ? <SpinnerIcon /> : <SheetIcon />}
                                        {isSavingToSheet ? 'กำลังบันทึก...' : 'บันทึก G-Sheet'}
                                    </button>
                                    <button
                                        onClick={handleExportCSV}
                                        disabled={isBusy}
                                        title="Export current view to CSV"
                                        className="bg-gray-700 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-opacity-75 transition duration-300 ease-in-out flex items-center disabled:bg-gray-400 disabled:cursor-not-allowed"
                                    >
                                        <CsvIcon />
                                        CSV
                                    </button>
                                    <button
                                        onClick={handleGenerateReport}
                                        disabled={isBusy}
                                        title="Export summary to PDF"
                                        className="bg-red-600 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-75 transition duration-300 ease-in-out flex items-center disabled:bg-gray-400 disabled:cursor-not-allowed"
                                    >
                                        {isGeneratingReport ? <SpinnerIcon /> : <PdfIcon />}
                                        {isGeneratingReport ? 'กำลังสร้าง...' : 'PDF สรุป'}
                                    </button>
                                </div>
                            </div>
                            {currentMonthData.length > 0 ? (
                                 <SalesTable data={currentMonthData} comparisonData={comparisonData} comparisonPeriod={comparisonPeriod} />
                            ) : (
                                <div className="mt-16 text-center text-gray-500">
                                    <p className="text-xl">ไม่พบข้อมูลสำหรับเขต {selectedRegion || 'ที่เลือก'} ในเดือน {selectedMonth} ปี {selectedYear}</p>
                                    {searchTerm && <p>"{searchTerm}" ไม่ตรงกับชื่อร้านค้าใดๆ</p>}
                                    <p>กรุณาเลือกเขตอื่นหรือ "ทุกเขต" เพื่อดูข้อมูล</p>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="mt-16 text-center text-gray-500">
                        <p className="text-xl">ยังไม่มีข้อมูลสำหรับเดือน {selectedMonth} ปี {selectedYear}</p>
                        <p>กรุณาอัพโหลดไฟล์ข้อมูลเพื่อเริ่มต้น</p>
                    </div>
                )}

                {showTop10 && (
                    <Top10Analysis 
                        allData={allSalesData}
                        currentYear={selectedYear}
                        currentMonth={selectedMonth}
                        onClose={() => setShowTop10(false)}
                    />
                )}
                {isGeneratingReport && (
                    <div className="absolute -left-[9999px] top-0 p-1" aria-hidden="true">
                        <div ref={reportComponentRef}>
                            <ReportGenerator
                                currentData={allSalesData[selectedYear]?.[selectedMonth] || []}
                                comparisonData={comparisonData}
                                year={selectedYear}
                                month={selectedMonth}
                                comparisonPeriod={comparisonPeriod}
                            />
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default App;