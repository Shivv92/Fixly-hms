export const demoPatients = [
  { id: 'FH-10982', name: 'Olivia Mitchell', age: '32', gender: 'Female', phone: '+1 202 555 0147', email: 'olivia.mitchell@example.com', bloodGroup: 'O+', address: '1824 Willow Street, Boston, MA', registrationDate: '2026-10-30' },
  { id: 'FH-10981', name: 'Ethan Williams', age: '45', gender: 'Male', phone: '+1 202 555 0182', email: 'ethan.williams@example.com', bloodGroup: 'A+', address: '743 Pine Avenue, Chicago, IL', registrationDate: '2026-10-29' },
  { id: 'FH-10980', name: 'Sophia Johnson', age: '8', gender: 'Female', phone: '+1 202 555 0163', email: 'sophia.johnson@example.com', bloodGroup: 'B+', address: '91 Maple Lane, Austin, TX', registrationDate: '2026-10-28' },
  { id: 'FH-10979', name: 'Liam Anderson', age: '58', gender: 'Male', phone: '+1 202 555 0129', email: 'liam.anderson@example.com', bloodGroup: 'AB+', address: '447 Lake Road, Seattle, WA', registrationDate: '2026-10-27' },
  { id: 'FH-10978', name: 'Emma Thompson', age: '27', gender: 'Female', phone: '+1 202 555 0158', email: 'emma.thompson@example.com', bloodGroup: 'A-', address: '620 Cedar Drive, Denver, CO', registrationDate: '2026-10-26' },
]

export const demoDoctors = [
  { id: 'DR-1001', name: 'Dr. Sarah Collins', specialization: 'Cardiologist', department: 'Cardiology', phone: '+1 202 555 0101', email: 'sarah.collins@fixlyhospital.com', days: 'Mon, Tue, Thu, Fri', fees: '180', availability: 'Available' },
  { id: 'DR-1002', name: 'Dr. James Lee', specialization: 'Orthopedic Surgeon', department: 'Orthopedics', phone: '+1 202 555 0102', email: 'james.lee@fixlyhospital.com', days: 'Mon, Wed, Fri', fees: '160', availability: 'In consultation' },
  { id: 'DR-1003', name: 'Dr. Emily Davis', specialization: 'Pediatrician', department: 'Pediatrics', phone: '+1 202 555 0103', email: 'emily.davis@fixlyhospital.com', days: 'Tue, Wed, Thu, Sat', fees: '140', availability: 'Available' },
  { id: 'DR-1004', name: 'Dr. Robert Allen', specialization: 'Neurologist', department: 'Neurology', phone: '+1 202 555 0104', email: 'robert.allen@fixlyhospital.com', days: 'Mon, Tue, Wed', fees: '220', availability: 'Off duty' },
  { id: 'DR-1005', name: 'Dr. Priya Shah', specialization: 'Dermatologist', department: 'Dermatology', phone: '+1 202 555 0105', email: 'priya.shah@fixlyhospital.com', days: 'Thu, Fri, Sat', fees: '150', availability: 'Available' },
]

export const demoAppointments = [
  { id: 'APT-2041', patientId: 'FH-10982', patientName: 'Olivia Mitchell', doctorId: 'DR-1001', doctorName: 'Dr. Sarah Collins', department: 'Cardiology', date: '2026-11-01', time: '09:30', status: 'Scheduled' },
  { id: 'APT-2042', patientId: 'FH-10981', patientName: 'Ethan Williams', doctorId: 'DR-1002', doctorName: 'Dr. James Lee', department: 'Orthopedics', date: '2026-11-01', time: '10:00', status: 'Scheduled' },
  { id: 'APT-2043', patientId: 'FH-10980', patientName: 'Sophia Johnson', doctorId: 'DR-1003', doctorName: 'Dr. Emily Davis', department: 'Pediatrics', date: '2026-10-31', time: '11:15', status: 'Completed' },
  { id: 'APT-2044', patientId: 'FH-10979', patientName: 'Liam Anderson', doctorId: 'DR-1004', doctorName: 'Dr. Robert Allen', department: 'Neurology', date: '2026-10-30', time: '14:00', status: 'Cancelled' },
]
