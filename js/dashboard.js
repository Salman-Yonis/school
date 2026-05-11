import { supabase } from './supabase.js'
import { redirectIfLoggedOut, bindLogoutButtons, showToast } from './auth.js'

async function fetchCounts() {
  const [{ data: students }, { data: teachers }, { data: exams }, { data: attendance }] = await Promise.all([
    supabase.from('students').select('id', { count: 'exact' }),
    supabase.from('teachers').select('id', { count: 'exact' }),
    supabase.from('exams').select('id', { count: 'exact' }),
    supabase.from('attendance').select('id', { count: 'exact' }).eq('date', new Date().toISOString().slice(0, 10))
  ])

  return {
    totalStudents: students?.length ?? 0,
    totalTeachers: teachers?.length ?? 0,
    totalExams: exams?.length ?? 0,
    attendanceToday: attendance?.length ?? 0
  }
}

async function fetchAttendanceSummary() {
  const { data, error } = await supabase.from('attendance').select('status', { count: 'exact' }).eq('date', new Date().toISOString().slice(0, 10))
  if (error) {
    showToast('Unable to load attendance summary', 'error')
    return { present: 0, absent: 0, late: 0 }
  }

  const summary = { present: 0, absent: 0, late: 0 }
  data?.forEach((row) => {
    if (row.status === 'Present') summary.present += 1
    if (row.status === 'Absent') summary.absent += 1
    if (row.status === 'Late') summary.late += 1
  })
  return summary
}

async function fetchRecentStudents() {
  const { data, error } = await supabase.from('students').select('full_name, class_name, created_at').order('created_at', { ascending: false }).limit(5)
  if (error) {
    showToast('Unable to load recent students', 'error')
    return []
  }
  return data
}

function renderRecentStudents(students) {
  const list = document.querySelector('#recent-students')
  if (!list) return
  list.innerHTML = ''
  if (!students?.length) {
    list.innerHTML = '<li class="empty-state">No recent students available yet.</li>'
    return
  }
  students.forEach((student) => {
    const item = document.createElement('li')
    item.className = 'recent-item'
    item.innerHTML = `<div><strong>${student.full_name}</strong><p>${student.class_name}</p></div><span>${new Date(student.created_at).toLocaleDateString()}</span>`
    list.appendChild(item)
  })
}

function renderStats({ totalStudents, totalTeachers, totalExams, attendanceToday }) {
  document.querySelector('#total-students').textContent = totalStudents
  document.querySelector('#total-teachers').textContent = totalTeachers
  document.querySelector('#total-exams').textContent = totalExams
  document.querySelector('#attendance-today').textContent = attendanceToday
}

function renderAttendanceSummary(summary) {
  document.querySelector('#present-count').textContent = summary.present
  document.querySelector('#absent-count').textContent = summary.absent
  document.querySelector('#late-count').textContent = summary.late
}

export async function initDashboard() {
  const authOk = await redirectIfLoggedOut()
  if (!authOk) return
  bindLogoutButtons()
  try {
    const counts = await fetchCounts()
    renderStats(counts)
    renderAttendanceSummary(await fetchAttendanceSummary())
    renderRecentStudents(await fetchRecentStudents())
  } catch (error) {
    showToast('Unable to load dashboard data', 'error')
  }
}

initDashboard()
