import { supabase } from './supabase.js'
import { redirectIfLoggedOut, bindLogoutButtons, showToast } from './auth.js'

const attendanceForm = document.querySelector('#attendance-form')
const attendanceStudent = document.querySelector('#attendance-student')
const attendanceTableBody = document.querySelector('#attendance-table-body')

let attendanceCache = []

function formatDate(value) {
  return new Date(value).toLocaleDateString()
}

function renderAttendance(records) {
  if (!attendanceTableBody) return
  attendanceTableBody.innerHTML = ''
  if (!records.length) {
    attendanceTableBody.innerHTML = '<tr><td colspan="4" class="empty-state">No attendance records available.</td></tr>'
    return
  }
  records.forEach((record) => {
    const row = document.createElement('tr')
    const badge = record.status === 'Present' ? 'tag-present' : record.status === 'Absent' ? 'tag-absent' : 'tag-late'
    row.innerHTML = `
      <td>${formatDate(record.date)}</td>
      <td>${record.student_name}</td>
      <td><span class="tag ${badge}">${record.status}</span></td>
      <td><button class="btn btn-secondary" data-action="delete" data-id="${record.id}">Delete</button></td>`
    attendanceTableBody.appendChild(row)
  })
}

async function loadStudentOptions() {
  const { data, error } = await supabase.from('students').select('id, full_name').order('full_name')
  if (error) {
    showToast('Cannot load student list', 'error')
    return
  }
  attendanceStudent.innerHTML = '<option value="">Select student</option>'
  data?.forEach((student) => {
    const option = document.createElement('option')
    option.value = student.id
    option.textContent = student.full_name
    attendanceStudent.appendChild(option)
  })
}

async function loadAttendance() {
  const { data, error } = await supabase.from('attendance').select('id, student_id, status, date, students(full_name)').order('date', { ascending: false }).limit(50)
  if (error) {
    showToast('Unable to load attendance history', 'error')
    return
  }
  attendanceCache = data?.map((item) => ({
    ...item,
    student_name: item.students?.full_name || 'Unknown'
  })) || []
  renderAttendance(attendanceCache)
}

attendanceForm?.addEventListener('submit', async (event) => {
  event.preventDefault()
  const formData = new FormData(attendanceForm)
  const payload = {
    student_id: formData.get('student_id'),
    status: formData.get('status'),
    date: formData.get('date')
  }
  if (!payload.student_id || !payload.status || !payload.date) {
    showToast('Please select student, status, and date.', 'error')
    return
  }

  const { error } = await supabase.from('attendance').insert([payload])
  if (error) {
    showToast('Failed to save attendance', 'error')
    return
  }

  showToast('Attendance marked successfully')
  attendanceForm.reset()
  attendanceForm.date.value = new Date().toISOString().slice(0, 10)
  await loadAttendance()
})

attendanceTableBody?.addEventListener('click', async (event) => {
  const target = event.target.closest('button')
  if (!target) return
  const action = target.dataset.action
  const id = target.dataset.id
  if (action === 'delete') {
    const confirmed = confirm('Remove this attendance record?')
    if (!confirmed) return
    const { error } = await supabase.from('attendance').delete().eq('id', id)
    if (error) {
      showToast('Unable to delete record', 'error')
      return
    }
    showToast('Attendance entry removed')
    await loadAttendance()
  }
})

export async function initAttendancePage() {
  const authOk = await redirectIfLoggedOut()
  if (!authOk) return
  bindLogoutButtons()
  await loadStudentOptions()
  await loadAttendance()
  const dateInput = document.querySelector('#attendance-date')
  if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10)
}

initAttendancePage()
