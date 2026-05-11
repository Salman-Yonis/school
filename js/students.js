import { supabase } from './supabase.js'
import { redirectIfLoggedOut, bindLogoutButtons, showToast } from './auth.js'

const studentForm = document.querySelector('#student-form')
const studentTableBody = document.querySelector('#student-table-body')
const studentSearch = document.querySelector('#student-search')
const studentCount = document.querySelector('#student-count')
const cancelStudent = document.querySelector('#cancel-student')

let editStudentId = null
let studentsCache = []

function formatDate(value) {
  return new Date(value).toLocaleDateString()
}

function updateStudentSummary() {
  const total = studentsCache.length
  studentCount.textContent = `${total} record${total === 1 ? '' : 's'}`
}

function renderStudents(filtered = studentsCache) {
  if (!studentTableBody) return
  studentTableBody.innerHTML = ''
  if (!filtered.length) {
    studentTableBody.innerHTML = '<tr><td colspan="6" class="empty-state">No students found.</td></tr>'
    return
  }
  filtered.forEach((student) => {
    const row = document.createElement('tr')
    row.innerHTML = `
      <td>${student.full_name}</td>
      <td>${student.gender}</td>
      <td>${student.class_name}</td>
      <td>${student.phone}</td>
      <td>${formatDate(student.created_at)}</td>
      <td>
        <button class="btn btn-ghost" data-action="edit" data-id="${student.id}">Edit</button>
        <button class="btn btn-secondary" data-action="delete" data-id="${student.id}">Delete</button>
      </td>`
    studentTableBody.appendChild(row)
  })
}

function resetStudentForm() {
  studentForm.reset()
  editStudentId = null
  studentForm.querySelector('button[type="submit"]').textContent = 'Save student'
}

async function loadStudents() {
  const { data, error } = await supabase.from('students').select('*').order('created_at', { ascending: false })
  if (error) {
    showToast('Unable to load students', 'error')
    return
  }
  studentsCache = data || []
  updateStudentSummary()
  renderStudents(studentsCache)
}

function applyStudentFilter() {
  const query = studentSearch.value.trim().toLowerCase()
  const filtered = studentsCache.filter((student) => {
    return student.full_name.toLowerCase().includes(query) || student.class_name.toLowerCase().includes(query) || student.phone.toLowerCase().includes(query)
  })
  renderStudents(filtered)
}

async function saveStudent(data) {
  if (editStudentId) {
    const { error } = await supabase.from('students').update(data).eq('id', editStudentId)
    if (error) throw error
    showToast('Student updated successfully')
  } else {
    const { error } = await supabase.from('students').insert([data])
    if (error) throw error
    showToast('Student added successfully')
  }
  await loadStudents()
  resetStudentForm()
}

studentForm?.addEventListener('submit', async (event) => {
  event.preventDefault()
  const formData = new FormData(studentForm)
  const payload = {
    full_name: formData.get('full_name').trim(),
    gender: formData.get('gender'),
    class_name: formData.get('class_name').trim(),
    phone: formData.get('phone').trim(),
    address: formData.get('address').trim()
  }
  if (!payload.full_name || !payload.gender || !payload.class_name || !payload.phone || !payload.address) {
    showToast('Please fill in all fields.', 'error')
    return
  }
  try {
    await saveStudent(payload)
  } catch (error) {
    showToast(error.message, 'error')
  }
})

cancelStudent?.addEventListener('click', resetStudentForm)
studentSearch?.addEventListener('input', applyStudentFilter)

studentTableBody?.addEventListener('click', async (event) => {
  const target = event.target.closest('button')
  if (!target) return
  const action = target.dataset.action
  const id = target.dataset.id
  const student = studentsCache.find((item) => item.id === id)

  if (action === 'edit' && student) {
    editStudentId = id
    studentForm.full_name.value = student.full_name
    studentForm.gender.value = student.gender
    studentForm.class_name.value = student.class_name
    studentForm.phone.value = student.phone
    studentForm.address.value = student.address
    studentForm.querySelector('button[type="submit"]').textContent = 'Update student'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (action === 'delete' && student) {
    const confirmed = confirm(`Delete ${student.full_name} permanently?`)
    if (!confirmed) return
    const { error } = await supabase.from('students').delete().eq('id', id)
    if (error) {
      showToast('Failed to delete student', 'error')
      return
    }
    showToast('Student deleted')
    await loadStudents()
  }
})

export async function initStudentsPage() {
  const authOk = await redirectIfLoggedOut()
  if (!authOk) return
  bindLogoutButtons()
  await loadStudents()
}

initStudentsPage()
