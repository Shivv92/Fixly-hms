import { isBedRecord, readRecordArray } from './recordStorage.js'

export const bedStorageKey = 'fixly-hms-beds'

export function loadBeds() {
  const result = readRecordArray(bedStorageKey, [], isBedRecord)
  return { beds: result.records, error: result.error }
}

export function summarizeBeds(beds) {
  return {
    total: beds.length,
    available: beds.filter((bed) => bed.status === 'Available').length,
    occupied: beds.filter((bed) => bed.status === 'Occupied').length,
    maintenance: beds.filter((bed) => bed.status === 'Maintenance').length,
  }
}
