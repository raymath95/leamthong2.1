
import { ShopData, AllSalesData } from '../types';

const GOOGLE_APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzPN8sexmxm-ULPKHdWSNifoAD_0cG5Eeip_Bo_9Wk3WNH2HBKxKdq4j3w_DYIuiRtl/exec';

// The ID of the Google Sheet where data will be saved.
const SPREADSHEET_ID = '1ZxfqigOrfBjswyxoQpJAobPa5U15rikqD_6DAP4NcOo';
export const GOOGLE_SHEET_URL = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit`;

interface SavePayload {
    year: string;
    month: string;
    data: ShopData[];
}

export const saveDataToSheet = async (payload: SavePayload): Promise<void> => {
    if (GOOGLE_APPS_SCRIPT_URL.includes('YOUR_DEPLOYMENT_ID')) {
        throw new Error('กรุณาตั้งค่า Google Apps Script URL ในไฟล์ services/googleSheetService.ts ตามคำแนะนำใน comment');
    }

    try {
        // We use 'no-cors' mode to bypass CORS preflight issues with Google Apps Script.
        // This is a "fire-and-forget" request; we cannot read the response.
        await fetch(GOOGLE_APPS_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            body: JSON.stringify(payload),
            // Using text/plain avoids the CORS preflight request.
            // The Apps Script must be configured to parse the text body as JSON.
            headers: {
                "Content-Type": "text/plain",
            },
        });
        
        // Since we can't read the response, we assume success if fetch doesn't throw.
    } catch (error) {
        console.error("Error saving to Google Sheet:", error);
        // Re-throw network errors to be caught by the calling component.
        throw error;
    }
};

export const loadDataFromSheet = async (): Promise<AllSalesData> => {
    if (GOOGLE_APPS_SCRIPT_URL.includes('YOUR_DEPLOYMENT_ID')) {
        throw new Error('กรุณาตั้งค่า Google Apps Script URL ในไฟล์ services/googleSheetService.ts');
    }

    try {
        const response = await fetch(GOOGLE_APPS_SCRIPT_URL, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
            },
        });

        if (!response.ok) {
            throw new Error(`เกิดข้อผิดพลาดจากเซิร์ฟเวอร์: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        
        // Assuming the script returns the data in the format { status: "success", data: AllSalesData }
        if (data && data.status === 'success' && data.data) {
            return data.data as AllSalesData;
        } else {
             throw new Error('รูปแบบข้อมูลที่ได้รับจาก Google Sheet ไม่ถูกต้อง หรือการดำเนินการล้มเหลว');
        }

    } catch (error) {
        console.error("Error loading from Google Sheet:", error);
        
        if (error instanceof TypeError) { // This often indicates a network or CORS error
             throw new Error(
                'ไม่สามารถเชื่อมต่อได้ อาจต้องอัปเดต Google Apps Script เพื่อให้รองรับการดึงข้อมูล (doGet) และ Deploy ใหม่โดยตั้งค่าการเข้าถึงเป็น "Anyone"'
             );
        }
        // Re-throw other errors (like JSON parsing errors or custom errors from above)
        throw error;
    }
};
