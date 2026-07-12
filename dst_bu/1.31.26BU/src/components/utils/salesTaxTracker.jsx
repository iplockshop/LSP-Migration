import { api } from "@/api/apiClient";

/**
 * Sales Tax Quarter Tracker
 *
 * Quarter Schedule:
 * Q1: Dec–Jan–Feb
 * Q2: Mar–Apr–May
 * Q3: Jun–Jul–Aug
 * Q4: Sep–Oct–Nov
 */

// Get the current quarter based on the locksmith quarter schedule
export function getCurrentQuarter(date = new Date()) {
  const month = date.getMonth(); // 0-11

  // Q1: Dec(11), Jan(0), Feb(1)
  if (month === 11 || month === 0 || month === 1) {
    return { quarter: 1, year: month === 11 ? date.getFullYear() + 1 : date.getFullYear() };
  }
  // Q2: Mar(2), Apr(3), May(4)
  if (month >= 2 && month <= 4) {
    return { quarter: 2, year: date.getFullYear() };
  }
  // Q3: Jun(5), Jul(6), Aug(7)
  if (month >= 5 && month <= 7) {
    return { quarter: 3, year: date.getFullYear() };
  }
  // Q4: Sep(8), Oct(9), Nov(10)
  return { quarter: 4, year: date.getFullYear() };
}

// Get quarter start and end dates
export function getQuarterDates(quarter, year) {
  let startMonth, endMonth;

  switch (quarter) {
    case 1: // Dec–Jan–Feb
      startMonth = 11; // December
      endMonth = 1; // February
      break;
    case 2: // Mar–Apr–May
      startMonth = 2; // March
      endMonth = 4; // May
      break;
    case 3: // Jun–Jul–Aug
      startMonth = 5; // June
      endMonth = 7; // August
      break;
    case 4: // Sep–Oct–Nov
      startMonth = 8; // September
      endMonth = 10; // November
      break;
    default:
      throw new Error("Invalid quarter");
  }

  const startYear = quarter === 1 ? year - 1 : year;
  const endYear = year;

  const startDate = new Date(startYear, startMonth, 1);
  const endDate = new Date(endYear, endMonth + 1, 0);

  return {
    start_date: startDate.toISOString().split("T")[0],
    end_date: endDate.toISOString().split("T")[0],
  };
}

// Calculate total tax collected for a specific quarter
export async function calculateQuarterTax(quarter, year) {
  try {
    const { start_date, end_date } = getQuarterDates(quarter, year);

    // Get all invoices in this quarter
    const allInvoices = await api.get("/invoices");

    const taxTotal = allInvoices
      .filter((inv) => {
        if (!inv.date || inv.tax_exempt) return false;
        const invDate = inv.date;
        return invDate >= start_date && invDate <= end_date;
      })
      .reduce((sum, inv) => sum + (inv.tax_amount || 0), 0);

    return taxTotal;
  } catch (error) {
    console.error("Error calculating quarter tax:", error);
    return 0;
  }
}

// Get or create the current quarter record
export async function getCurrentQuarterRecord() {
  try {
    const { quarter, year } = getCurrentQuarter();
    const quarterName = `Q${quarter} ${year}`;

    const existingQuarters = await api.get("/sales-tax-quarters");
    let quarterRecord = existingQuarters.find((q) => q.quarter_name === quarterName);

    if (!quarterRecord) {
      const { start_date, end_date } = getQuarterDates(quarter, year);
      const taxTotal = await calculateQuarterTax(quarter, year);

      quarterRecord = await api.post("/sales-tax-quarters", {
        quarter_name: quarterName,
        start_date,
        end_date,
        total_tax_collected: taxTotal,
        is_archived: false,
      });
    }

    return quarterRecord;
  } catch (error) {
    console.error("Error getting current quarter record:", error);
    return null;
  }
}

// Update quarter tax total
export async function updateCurrentQuarterTax() {
  try {
    const quarterRecord = await getCurrentQuarterRecord();
    if (!quarterRecord || quarterRecord.is_archived) return;

    const { quarter, year } = getCurrentQuarter();
    const taxTotal = await calculateQuarterTax(quarter, year);

    await api.put(`/sales-tax-quarters/${quarterRecord.id}`, {
      total_tax_collected: taxTotal,
    });

    return taxTotal;
  } catch (error) {
    console.error("Error updating quarter tax:", error);
    return null;
  }
}

// Archive a quarter
export async function archiveQuarter(quarterName) {
  try {
    const existingQuarters = await api.get("/sales-tax-quarters");
    const quarterRecord = existingQuarters.find((q) => q.quarter_name === quarterName);

    if (!quarterRecord) throw new Error("Quarter not found");

    if (quarterRecord.is_archived) return quarterRecord;

    const archivedQuarter = await api.put(`/sales-tax-quarters/${quarterRecord.id}`, {
      is_archived: true,
      archived_date: new Date().toISOString(),
    });

    return archivedQuarter;
  } catch (error) {
    console.error("Error archiving quarter:", error);
    return null;
  }
}

// Get all archived quarters
export async function getArchivedQuarters() {
  try {
    const allQuarters = await api.get("/sales-tax-quarters");
    return allQuarters.filter((q) => q.is_archived);
  } catch (error) {
    console.error("Error getting archived quarters:", error);
    return [];
  }
}

// Check if we need to start a new quarter
export async function checkAndRotateQuarter() {
  try {
    const { quarter, year } = getCurrentQuarter();
    const currentQuarterName = `Q${quarter} ${year}`;

    const existingQuarters = await api.get("/sales-tax-quarters");
    const activeQuarters = existingQuarters.filter((q) => !q.is_archived);

    for (const q of activeQuarters) {
      if (q.quarter_name !== currentQuarterName) {
        await archiveQuarter(q.quarter_name);
      }
    }

    await getCurrentQuarterRecord();
  } catch (error) {
    console.error("Error rotating quarter:", error);
  }
}
