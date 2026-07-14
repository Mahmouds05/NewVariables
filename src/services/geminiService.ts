import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface AttendanceRecord {
  employeeName: string;
  employeeId: string;
  date: string;
  type: string; // e.g., "اذن حضور", "انصراف مبكر", "سنوي", etc.
  duration?: string;
  originalText: string;
}

export async function parseAttendanceMessages(
  messages: string,
  referenceList: string
): Promise<AttendanceRecord[]> {
  const prompt = `
    You are an expert HR assistant in an Arabic-speaking environment. 
    Your task is to parse a series of WhatsApp messages containing attendance updates and map them to the provided reference list of employees.

    ### REFERENCE LIST FORMAT:
    Each employee line in the reference list is formatted as:
    "Full Name (Optional Nicknames) - ID"
    For example:
    - "أدهم عمر محمد محمد - 16445" -> Full Name is "أدهم عمر محمد محمد", ID is "16445"
    - "محمد عيد سيد زعفراني (زعفراني / زعفران) - 6273" -> Full Name is "محمد عيد سيد زعفراني", Nicknames are "زعفراني", "زعفران", ID is "6273"
    - "محمد اشرف يسري امين (موكشا / موكشة) - 12910" -> Full Name is "محمد اشرف يسري امين", Nicknames are "موكشا", "موكشة", ID is "12910"

    ### REFERENCE LIST:
    ${referenceList}

    ### WHATSAPP MESSAGES:
    ${messages}

    ### INSTRUCTIONS:
    1. Identify each unique attendance update.
    2. Match the name or nickname mentioned in the message to an employee in the REFERENCE LIST.
    3. If a nickname (like "موكشا" or "زعفران") is used, map it to the full clean employee name and extract the exact ID from that line in the reference list.
    4. For each identified attendance record:
       - Set "employeeName" to the employee's full clean name from the reference list (excluding nicknames in parentheses and the dash/ID).
       - Set "employeeId" to the numerical employee ID extracted from after the dash '-' on that matching employee's line. This is extremely important! Every matched employee must have their exact ID from the list in this field. Do not put the name or a blank value in "employeeId".
       - Set "date" to the date mentioned in YYYY-MM-DD format if possible, or as written if not. (The user uses formats like 3/5 which means May 3rd, infer the current year 2026).
       - Set "type" to the Arabic attendance type (e.g., "إذن انصراف", "غياب", "إذن حضور", "سنوي", "مرضي").
       - Set "duration" to any duration mentioned (e.g. "ساعة", "ساعتين", "يوم").
       - Set "originalText" to the exact WhatsApp text snippet for this record.
    5. Handle ranges (e.g., "3/5 4/5" means two separate dates or a range). Return separate objects for each date if it's a range.
    6. Return a JSON array of objects.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              employeeName: { 
                type: Type.STRING,
                description: "The full clean name of the employee matched from the reference list (e.g. 'محمد اشرف يسري امين'). Do not include nicknames or the ID."
              },
              employeeId: { 
                type: Type.STRING,
                description: "The numerical/alphanumeric employee ID extracted from the matched employee line (the number after the dash '-'). For example: '12910'. This must never be empty or undefined."
              },
              date: { 
                type: Type.STRING,
                description: "The date of the attendance update (e.g. '2026-05-03' or '2026-05-04')."
              },
              type: { 
                type: Type.STRING,
                description: "The type of attendance update in Arabic (e.g. 'إذن انصراف', 'سنوي', 'مرضي')."
              },
              duration: { 
                type: Type.STRING,
                description: "The duration of the leave/permission if specified (e.g. 'ساعة', 'ساعتين')."
              },
              originalText: { 
                type: Type.STRING,
                description: "The exact line or snippet from the WhatsApp messages containing this update."
              },
            },
            required: ["employeeName", "employeeId", "date", "type", "originalText"],
          },
        },
      },
    });

    const text = response.text;
    if (!text) return [];
    return JSON.parse(text);
  } catch (error) {
    console.error("AI Parsing Error:", error);
    throw new Error("Failed to parse messages. Please try again.");
  }
}
