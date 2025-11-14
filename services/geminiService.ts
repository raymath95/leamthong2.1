import { GoogleGenAI, Type, Part } from "@google/genai";
import type { RawShopData } from '../types';
import * as XLSX from 'xlsx';
import * as pdfjsLib from 'pdfjs-dist';

// Setup PDF.js worker to ensure it runs in the browser environment.
// The URL is taken directly from the CDN path defined in the importmap.
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://aistudiocdn.com/pdfjs-dist@^4.5.136/build/pdf.worker.mjs';

export const extractDataFromFile = async (file: File, setStatusMessage: (msg: string) => void): Promise<RawShopData[]> => {
    if (!process.env.API_KEY) {
        throw new Error("API key is not configured.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    let parts: Part[];
    const fileMimeType = file.type;
    const fileName = file.name.toLowerCase();

    if (fileMimeType.startsWith("image/")) {
        setStatusMessage('กำลังอ่านข้อมูลรูปภาพ...');
        const base64EncodedData = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve((reader.result as string).split(",")[1]);
            reader.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์รูปภาพได้ ไฟล์อาจจะเสียหาย"));
            reader.readAsDataURL(file);
        });
        parts = [
            { inlineData: { data: base64EncodedData, mimeType: file.type } },
            { text: `
                จากรูปภาพรายงานยอดขายปุ๋ย YVP ที่แนบมานี้ โปรดดึงข้อมูลของแต่ละร้านค้าอย่างละเอียดและแม่นยำ
                รูปภาพอาจมีคุณภาพไม่ดีหรือมีข้อผิดพลาดจากการสแกน (OCR errors) โปรดใช้ความสามารถในการตีความและแก้ไขชื่อร้านค้าและข้อมูลตัวเลขให้ถูกต้องสมบูรณ์ที่สุด
                ข้อมูลที่ต้องการคือ เขต (region), ชื่อร้าน (shopName), ยอดสะสมปุ๋ยสูตร (formulaFertilizer), และ ยอดสะสมแม่ปุ๋ย (primaryFertilizer).
                ส่งคืนข้อมูลเป็น JSON array ของ object ตาม schema ที่กำหนดเท่านั้น ห้ามมีข้อมูลอื่นนอกเหนือจากนี้ และต้องส่งข้อมูลกลับมาให้ครบถ้วนทุกรายการที่ปรากฏในภาพ.
            `}
        ];
    } else {
        let content = '';
        const fileExtension = fileName.split('.').pop();
        
        setStatusMessage('กำลังแปลงไฟล์...');
        
        const arrayBuffer = await file.arrayBuffer();

        if (fileExtension === 'xls' || fileExtension === 'xlsx') {
            try {
                setStatusMessage('กำลังอ่านไฟล์ Excel...');
                const workbook = XLSX.read(arrayBuffer, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                content = XLSX.utils.sheet_to_csv(worksheet);
            } catch (err) {
                console.error("Error processing Excel file:", err);
                throw new Error("ไม่สามารถประมวลผลไฟล์ Excel ได้ อาจเป็นเพราะไฟล์เสียหายหรือมีรูปแบบที่ไม่ถูกต้อง");
            }
        } else if (fileExtension === 'pdf') {
            try {
                setStatusMessage('กำลังอ่านไฟล์ PDF...');
                const pdf = await pdfjsLib.getDocument({ 
                    data: arrayBuffer,
                    cMapUrl: 'https://aistudiocdn.com/pdfjs-dist@^4.5.136/cmaps/',
                    cMapPacked: true,
                }).promise;
                let fullText = '';
                for (let i = 1; i <= pdf.numPages; i++) {
                    const page = await pdf.getPage(i);
                    const textContent = await page.getTextContent();
                    const pageText = textContent.items.map(item => ('str' in item ? item.str : '')).join(' ');
                    fullText += pageText + '\n\n';
                }
                content = fullText;
            } catch (err) {
                console.error("Error processing PDF file:", err);
                throw new Error("ไม่สามารถประมวลผลไฟล์ PDF ได้ อาจเป็นเพราะไฟล์เสียหาย, มีรหัสผ่าน, หรือมีรูปแบบที่ไม่รองรับ");
            }
        } else if (fileExtension === 'csv' || fileMimeType === "text/csv") {
            try {
                setStatusMessage('กำลังอ่านไฟล์ CSV...');
                content = await file.text();
            } catch (err) {
                console.error("Error reading CSV file:", err);
                throw new Error("ไม่สามารถอ่านไฟล์ CSV ได้ อาจเป็นเพราะไฟล์เสียหายหรือมีการเข้ารหัส (encoding) ที่ไม่ถูกต้อง");
            }
        } else {
             throw new Error(`ไฟล์ประเภท '${file.type || fileExtension}' ยังไม่รองรับ`);
        }
        
        const promptForText = `
            จากข้อมูลที่ให้มานี้ ซึ่งถูกดึงมาจากไฟล์เอกสาร (อาจจะเป็น CSV, Excel, หรือ PDF) โปรดดึงข้อมูลยอดขายปุ๋ย YVP ของแต่ละร้านค้าอย่างละเอียดและแม่นยำ.
            
            **ข้อควรระวัง:** ข้อมูลจากไฟล์ PDF อาจมีการจัดรูปแบบและเว้นวรรคที่ไม่สมบูรณ์ หรือมีข้อผิดพลาดจากการแปลงอักขระ (character encoding errors).
            โปรดใช้ความสามารถในการตีความและแก้ไขชื่อร้านค้าและข้อมูลตัวเลขให้ถูกต้องสมบูรณ์ที่สุด.
            
            ข้อมูลที่ต้องดึงประกอบด้วย:
            - เขต (region): ตัวเลข 1-12
            - ชื่อร้าน (shopName): ชื่อของร้านค้า.
            - ยอดสะสมปุ๋ยสูตร (formulaFertilizer): ยอดขายปุ๋ยสูตร (หน่วยเป็นตัน)
            - ยอดสะสมแม่ปุ๋ย (primaryFertilizer): ยอดขายแม่ปุ๋ย (หน่วยเป็นตัน)

            กรุณาดึงข้อมูลให้ครบถ้วนทุกรายการ.
            ส่งคืนข้อมูลเป็น JSON array ของ object ตาม schema ที่กำหนดเท่านั้น อย่าใส่ข้อมูลอื่นนอกเหนือจากนี้.

            --- START OF DATA ---
            ${content}
            --- END OF DATA ---
        `;
        
        parts = [{ text: promptForText }];
    }

    setStatusMessage('กำลังส่งข้อมูลไปยัง AI...');

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{ parts }],
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        region: {
                            type: Type.INTEGER,
                            description: 'เขตของร้านค้า (ตัวเลข 1-12)',
                        },
                        shopName: {
                            type: Type.STRING,
                            description: 'ชื่อร้านค้า',
                        },
                        formulaFertilizer: {
                            type: Type.NUMBER,
                            description: 'ยอดสะสมปุ๋ยสูตร (ตัน)',
                        },
                        primaryFertilizer: {
                            type: Type.NUMBER,
                            description: 'ยอดสะสมแม่ปุ๋ย (ตัน)',
                        },
                    },
                    required: ["region", "shopName", "formulaFertilizer", "primaryFertilizer"]
                }
            }
        }
    });

    setStatusMessage('AI กำลังประมวลผลข้อมูล... (ขั้นตอนนี้อาจใช้เวลาสักครู่)');
    
    if (!response || !response.text) {
        const blockReason = response?.candidates?.[0]?.finishReason;
        const safetyRatings = response?.candidates?.[0]?.safetyRatings;
        let errorMessage = "AI ไม่สามารถสร้างคำตอบได้";
        if (blockReason === 'SAFETY') {
            errorMessage = `AI ปฏิเสธที่จะประมวลผลข้อมูลเนื่องจากเหตุผลด้านความปลอดภัย: ${safetyRatings?.map(r => r.category).join(', ')}. กรุณาตรวจสอบเนื้อหาในไฟล์ของคุณ`;
        } else if (blockReason) {
            errorMessage += ` (เหตุผล: ${blockReason})`;
        } else {
             errorMessage += " คำตอบที่ได้รับว่างเปล่า";
        }
        throw new Error(errorMessage);
    }
    
    try {
        setStatusMessage('กำลังรวบรวมข้อมูลจาก AI...');
        
        let jsonText = response.text.trim().replace(/^```(json)?\s*|```\s*$/g, '').trim();

        if (!jsonText) {
             throw new Error("AI ส่งคืนคำตอบที่ว่างเปล่าหลังจากทำความสะอาดข้อมูลแล้ว");
        }
        
        let data;
        try {
            data = JSON.parse(jsonText);
        } catch (parseError) {
            if (parseError instanceof SyntaxError && jsonText.lastIndexOf('}') > -1) {
                console.warn('JSON parsing failed. Attempting to repair truncated response.', parseError.message);
                const lastBrace = jsonText.lastIndexOf('}');
                const potentialJson = jsonText.substring(0, lastBrace + 1);
                
                const trimmedPotentialJson = potentialJson.trim();
                const repairedText = trimmedPotentialJson.startsWith('[') ? trimmedPotentialJson + ']' : trimmedPotentialJson;

                try {
                    data = JSON.parse(repairedText);
                    console.log('Successfully repaired and parsed JSON.');
                } catch (repairError) {
                    console.error('Failed to parse repaired JSON. Throwing original error.', repairError);
                    throw parseError; // Throw original error if repair fails
                }
            } else {
                throw parseError; // Re-throw if not a syntax error or can't be repaired
            }
        }
        
        if (!Array.isArray(data)) {
            console.warn("AI response was valid JSON but not an array:", data);
            throw new Error("ข้อมูลที่ AI ส่งกลับมาไม่อยู่ในรูปแบบรายการ (Array) ที่ถูกต้อง");
        }

        if (data.length === 0) {
            return []; // An empty list of sales data is a valid result.
        }
        
        const requiredKeys: (keyof RawShopData)[] = ["region", "shopName", "formulaFertilizer", "primaryFertilizer"];

        for (const [index, item] of data.entries()) {
            if (typeof item !== 'object' || item === null) {
                throw new Error(`รายการที่ ${index + 1} ในข้อมูลที่ได้รับมาไม่ใช่ object ที่ถูกต้อง`);
            }
            
            const missingKeys = requiredKeys.filter(key => !(key in item));
            if (missingKeys.length > 0) {
                throw new Error(`ข้อมูลที่ AI ส่งกลับมาขาดฟิลด์ที่จำเป็นในรายการที่ ${index + 1}: ${missingKeys.join(', ')}`);
            }
            
            const typeErrors: string[] = [];
            if (item.region === null || item.region === undefined || (typeof item.region === 'string' && item.region.trim() === '')) {
                typeErrors.push(`'region' (ต้องไม่เป็นค่าว่าง)`);
            }
            if (item.shopName === null || item.shopName === undefined || typeof item.shopName !== 'string' || item.shopName.trim() === '') {
                typeErrors.push(`'shopName' (ต้องเป็นข้อความที่ไม่ว่างเปล่า)`);
            }
            if (item.formulaFertilizer === null || item.formulaFertilizer === undefined || typeof item.formulaFertilizer !== 'number') {
                typeErrors.push(`'formulaFertilizer' (ต้องเป็นตัวเลข)`);
            }
            if (typeof item.primaryFertilizer !== 'number') {
                typeErrors.push(`'primaryFertilizer' (ต้องเป็นตัวเลข)`);
            }
            
            if (typeErrors.length > 0) {
                 throw new Error(`รายการที่ ${index + 1} (ร้าน: "${item.shopName || 'N/A'}") มีประเภทข้อมูลไม่ถูกต้อง: ${typeErrors.join(', ')}`);
            }
        }
        
        return data as RawShopData[];
    } catch (e) {
        console.error("Failed to parse or validate JSON response from Gemini:", response.text, e);
        
        let detailedError = "AI ไม่สามารถประมวลผลข้อมูลในรูปแบบที่ถูกต้องได้";
        if (e instanceof SyntaxError) {
            detailedError = "AI ส่งคืนข้อมูลที่ไม่ใช่รูปแบบ JSON ที่ถูกต้อง กรุณาลองใหม่อีกครั้ง หรือตรวจสอบไฟล์ต้นฉบับ";
        } else if (e instanceof Error) {
            detailedError = e.message;
        }

        throw new Error(`${detailedError}. Response from AI: ${response.text}`);
    }
};