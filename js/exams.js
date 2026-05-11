import { supabase } from './supabase.js'
import { redirectIfLoggedOut, bindLogoutButtons, showToast } from './auth.js'

const examForm = document.querySelector('#exam-form')
const examStudent = document.querySelector('#exam-student')
const examGrade = document.querySelector('#exam-grade')
const examMarks = document.querySelector('#exam-marks')
const examTableBody = document.querySelector('#exam-table-body')
const examSearch = document.querySelector('#exam-search')
const examCount = document.querySelector('#exam-count')
const cancelExam = document.querySelector('#cancel-exam')

let editExamId = null
let examsCache = []

function formatDate(value) {
  return new Date(value).toLocaleDateString()
}

function calculateGrade(marks) {
  if (marks >= 90) return 'A+'
  if (marks >= 80) return 'A'
  if (marks >= 70) return 'B+'
  if (marks >= 60) return 'B'
  if (marks >= 50) return 'C'
  if (marks >= 35) return 'D'
  return 'F'
}

function renderExams(filtered = examsCache) {
  examTableBody.innerHTML = ''
  if (!filtered.length) {
    examTableBody.innerHTML = '<tr><td colspan="6" class="empty-state">No exam results yet.</td></tr>'
    return
  }
  filtered.forEach((exam) => {
    const row = document.createElement('tr')
    row.innerHTML = `
      <td>${exam.student_name}</td>
      <td>${exam.subject}</td>
      <td>${exam.marks}</td>
      <td>${exam.grade}</td>
      <td>${formatDate(exam.created_at)}</td>
      <td>
        <button class="btn btn-ghost" data-action="edit" data-id="${exam.id}">Edit</button>
        <button class="btn btn-secondary" data-action="delete" data-id="${exam.id}">Delete</button>
      </td>`
    examTableBody.appendChild(row)
  })
}

function updateExamSummary() {
  const total = examsCache.length
  examCount.textContent = `${total} record${total === 1 ? '' : 's'}`
}

async function loadStudentOptions() {
  const { data, error } = await supabase.from('students').select('id, full_name').order('full_name')
  if (error) {
    showToast('Cannot load student list', 'error')
    return
  }
  examStudent.innerHTML = '<option value="">Select student</option>'
  data?.forEach((student) => {
    const option = document.createElement('option')
    option.value = student.id
    option.textContent = student.full_name
    examStudent.appendChild(option)
  })
}

async function loadExams() {
  const { data, error } = await supabase.from('exams').select('id, student_id, subject, marks, grade, created_at, students(full_name)').order('created_at', { ascending: false })
  if (error) {
    showToast('Unable to load exam results', 'error')
    return
  }
  examsCache = data?.map((item) => ({
    ...item,
    student_name: item.students?.full_name || 'Unknown'
  })) || []
  updateExamSummary()
  renderExams(examsCache)
}

function resetExamForm() {
  examForm.reset()
  editExamId = null
  examGrade.value = ''
  examForm.querySelector('button[type="submit"]').textContent = 'Save result'
}

function applyExamFilter() {
  const query = examSearch.value.trim().toLowerCase()
  const filtered = examsCache.filter((exam) => {
    return exam.student_name.toLowerCase().includes(query) || exam.subject.toLowerCase().includes(query) || exam.grade.toLowerCase().includes(query)
  })
  renderExams(filtered)
}

examMarks?.addEventListener('input', () => {
  const marks = Number(examMarks.value)
  if (!Number.isNaN(marks)) {
    examGrade.value = calculateGrade(marks)
  }
})

examForm?.addEventListener('submit', async (event) => {
  event.preventDefault()
  const formData = new FormData(examForm)
  const marks = Number(formData.get('marks'))
  const payload = {
    student_id: formData.get('student_id'),
    subject: formData.get('subject').trim(),
    marks,
    grade: calculateGrade(marks)
  }
  if (!payload.student_id || !payload.subject || Number.isNaN(payload.marks)) {
    showToast('Please complete all exam fields.', 'error')
    return
  }
  if (payload.marks < 0 || payload.marks > 100) {
    showToast('Marks must be between 0 and 100.', 'error')
    return
  }
  try {
    if (editExamId) {
      const { error } = await supabase.from('exams').update(payload).eq('id', editExamId)
      if (error) throw error
      showToast('Exam result updated')
    } else {
      const { error } = await supabase.from('exams').insert([payload])
      if (error) throw error
      showToast('Exam result added')
    }
    await loadExams()
    resetExamForm()
  } catch (error) {
    showToast(error.message, 'error')
  }
})

cancelExam?.addEventListener('click', resetExamForm)
examSearch?.addEventListener('input', applyExamFilter)

examTableBody?.addEventListener('click', async (event) => {
  const target = event.target.closest('button')
  if (!target) return
  const action = target.dataset.action
  const id = target.dataset.id
  const exam = examsCache.find((item) => item.id === id)

  if (action === 'edit' && exam) {
    editExamId = id
    examStudent.value = exam.student_id
    examForm.subject.value = exam.subject
    examMarks.value = exam.marks
    examGrade.value = exam.grade
    examForm.querySelector('button[type="submit"]').textContent = 'Update result'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (action === 'delete') {
    const confirmed = confirm('Delete this exam score?')
    if (!confirmed) return
    const { error } = await supabase.from('exams').delete().eq('id', id)
    if (error) {
      showToast('Unable to delete exam', 'error')
      return
    }
    showToast('Exam result removed')
    await loadExams()
  }
})

export async function initExamsPage() {
  const authOk = await redirectIfLoggedOut()
  if (!authOk) return
  bindLogoutButtons()
  await loadStudentOptions()
  await loadExams()
}

initExamsPage()
