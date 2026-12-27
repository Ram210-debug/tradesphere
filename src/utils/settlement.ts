export function calculateSettlementDate(executionDate: Date): string {

    const settlementDate = new Date(executionDate);

    settlementDate.setDate(settlementDate.getDate() + 1);

    while (
        settlementDate.getDay() === 0 ||
        settlementDate.getDay() === 6
    ) {
        settlementDate.setDate(settlementDate.getDate() + 1);
    }

    const year = settlementDate.getFullYear();

    const month = String(
        settlementDate.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        settlementDate.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}