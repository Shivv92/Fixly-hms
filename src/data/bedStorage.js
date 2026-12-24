export const bedStorageKey = 'fixly-hms-beds'

export const demoBeds = [
  { bedId: 'BED-101', ward: 'General Ward', room: '101', type: 'Standard', status: 'Occupied', patientId: 'FH-10982', patientName: 'Olivia Mitchell' },
  { bedId: 'BED-102', ward: 'General Ward', room: '101', type: 'Standard', status: 'Occupied', patientId: 'FH-10981', patientName: 'Ethan Williams' },
  { bedId: 'BED-103', ward: 'General Ward', room: '102', type: 'Standard', status: 'Available', patientId: '', patientName: '' },
  { bedId: 'BED-104', ward: 'General Ward', room: '102', type: 'Standard', status: 'Available', patientId: '', patientName: '' },
  { bedId: 'BED-105', ward: 'General Ward', room: '103', type: 'Standard', status: 'Occupied', patientId: 'FH-10980', patientName: 'Sophia Johnson' },
  { bedId: 'BED-106', ward: 'General Ward', room: '103', type: 'Standard', status: 'Available', patientId: '', patientName: '' },
  { bedId: 'BED-107', ward: 'ICU', room: '201', type: 'Critical care', status: 'Occupied', patientId: 'FH-10979', patientName: 'Liam Anderson' },
  { bedId: 'BED-108', ward: 'ICU', room: '201', type: 'Critical care', status: 'Available', patientId: '', patientName: '' },
  { bedId: 'BED-109', ward: 'ICU', room: '202', type: 'Critical care', status: 'Maintenance', patientId: '', patientName: '' },
  { bedId: 'BED-110', ward: 'Pediatrics', room: '301', type: 'Pediatric', status: 'Occupied', patientId: 'FH-10978', patientName: 'Emma Thompson' },
  { bedId: 'BED-111', ward: 'Pediatrics', room: '301', type: 'Pediatric', status: 'Available', patientId: '', patientName: '' },
  { bedId: 'BED-112', ward: 'Pediatrics', room: '302', type: 'Pediatric', status: 'Available', patientId: '', patientName: '' },
]

export function loadBeds() {
  try {
    const stored = window.localStorage.getItem(bedStorageKey)
    if (stored === null) return { beds: demoBeds, error: '' }
    const beds = JSON.parse(stored)
    if (!Array.isArray(beds)) throw new Error('Stored beds are not a list.')
    return { beds, error: '' }
  } catch (error) {
    console.error('Unable to read beds from local storage.', error)
    return { beds: demoBeds, error: 'Saved bed data could not be read. Browser storage may need attention.' }
  }
}

export function summarizeBeds(beds) {
  return {
    total: beds.length,
    available: beds.filter((bed) => bed.status === 'Available').length,
    occupied: beds.filter((bed) => bed.status === 'Occupied').length,
    maintenance: beds.filter((bed) => bed.status === 'Maintenance').length,
  }
}
