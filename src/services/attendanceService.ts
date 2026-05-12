export interface AttendanceRecord {
  employeeName: string;
  employeeId: string;
  date: string;
  type: string;
  duration?: string;
  originalText: string;
}

interface EmployeeRef {
  fullName: string;
  id: string;
  nicknames: string[];
}

export async function parseAttendanceMessages(
  messages: string,
  referenceList: string
): Promise<AttendanceRecord[]> {
  // 1. Parse Reference List
  const employees: EmployeeRef[] = referenceList.split("\n")
    .filter(line => line.trim())
    .map(line => {
      // Pattern: Full Name (Nickname) - ID
      // Example: محمد رمضان كامل محمد (زهيري) - 15652
      const idMatch = line.match(/-?\s*(\d+)$/);
      const id = idMatch ? idMatch[1] : "N/A";
      
      let namePart = line.replace(/-?\s*\d+$/, "").trim();
      let nicknames: string[] = [];
      const nicknameMatch = namePart.match(/\(([^)]+)\)/);
      if (nicknameMatch) {
        nicknames = nicknameMatch[1].split("/").map(s => s.trim());
        namePart = namePart.replace(/\([^)]+\)/, "").trim();
      }
      
      return { fullName: namePart, id, nicknames };
    });

  // 2. Process Messages
  const lines = messages.split("\n").filter(line => line.trim());
  const results: AttendanceRecord[] = [];

  for (const line of lines) {
    // Find employee
    let foundEmployee: EmployeeRef | null = null;
    for (const emp of employees) {
      if (line.includes(emp.fullName)) {
        foundEmployee = emp;
        break;
      }
      const foundNick = emp.nicknames.find(nick => line.includes(nick));
      if (foundNick) {
        foundEmployee = emp;
        break;
      }
    }

    if (!foundEmployee) continue;

    // Extract Dates (DD/MM)
    const dateMatches = Array.from(line.matchAll(/(\d{1,2}\/\d{1,2})/g));
    const dates = dateMatches.length > 0 ? dateMatches.map(m => m[0]) : ["-"];

    // Extract Type
    let type = "إذن غير معروف";
    if (line.includes("اذن") || line.includes("إذن")) {
       if (line.includes("انصراف")) type = "إذن انصراف";
       else if (line.includes("حضور")) type = "إذن حضور";
       else type = "إذن";
    } else if (line.includes("انيوال") || line.includes("سنوي")) {
      type = "سنوي (Annual)";
    } else if (line.includes("نص يوم")) {
      type = "نص يوم";
    } else if (line.includes("مرضي")) {
      type = "إجازة مرضية";
    }

    // Extract Duration
    let duration = "";
    if (line.includes("ساعة")) duration = "ساعة";
    if (line.includes("ساعتين")) duration = "ساعتين";
    const hoursMatch = line.match(/(\d+)\s*ساع/);
    if (hoursMatch) duration = `${hoursMatch[1]} ساعات`;

    // Add record for each date found
    for (const date of dates) {
      results.push({
        employeeName: foundEmployee.fullName,
        employeeId: foundEmployee.id,
        date: date,
        type: type,
        duration: duration,
        originalText: line
      });
    }
  }

  return results;
}
