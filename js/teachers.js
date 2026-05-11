import { supabase } from './supabase.js'
import { redirectIfLoggedOut, bindLogoutButtons, showToast } from './auth.js'

const teacherForm = document.querySelector('#teacher-form')
const teacherTableBody = document.querySelector('#teacher-table-body')
const teacherSearch = document.querySelector('#teacher-search')
const teacherCount = document.querySelector('#teacher-count')
const cancelTeacher = document.querySelector('#cancel-teacher')

let editTeacherId = null
let teachersCache = []

function formatDate(value) {
  return new Date(value).toLocaleDateString()
}

function renderTeachers(filtered = teachersCache) {
  teacherTableBody.innerHTML = ''
  if (!filtered.length) {
    teacherTableBody.innerHTML = '<tr><td colspan="5" class="empty-state">No teachers found.</td></tr>'
    return
  }
  filtered.forEach((teacher) => {
    const row = document.createElement('tr')
    row.innerHTML = `
      <td>${teacher.full_name}</td>
      <td>${teacher.subject}</td>
      <td>${teacher.phone}</td>
      <td>${formatDate(teacher.created_at)}</td>
      <td>
        <button class="btn btn-ghost" data-action="edit" data-id="${teacher.id}">Edit</button>
        <button class="btn btn-secondary" data-action="delete" data-id="${teacher.id}">Delete</button>
      </td>`
    teacherTableBody.appendChild(row)
  })
}

function updateTeacherSummary() {
  const total = teachersCache.length
  teacherCount.textContent = `${total} record${total === 1 ? '' : 's'}`
}

async function loadTeachers() {
  const { data, error } = await supabase.from('teachers').select('*').order('created_at', { ascending: false })
  if (error) {
    showToast('Unable to load teachers', 'error')
    return
  }
  teachersCache = data || []
  updateTeacherSummary()
  renderTeachers(teachersCache)
}

function applyTeacherFilter() {
  const query = teacherSearch.value.trim().toLowerCase()
  const filtered = teachersCache.filter((teacher) => {
    return teacher.full_name.toLowerCase().includes(query) || teacher.subject.toLowerCase().includes(query) || teacher.phone.toLowerCase().includes(query)
  })
  renderTeachers(filtered)
}

function resetTeacherForm() {
  teacherForm.reset()
  editTeacherId = null
  teacherForm.querySelector('button[type="submit"]').textContent = 'Save teacher'
}

async function saveTeacher(data) {
  if (editTeacherId) {
    const { error } = await supabase.from('teachers').update(data).eq('id', editTeacherId)
    if (error) throw error
    showToast('Teacher updated successfully')
  } else {
    const { error } = await supabase.from('teachers').insert([data])
    if (error) throw error
    showToast('Teacher added successfully')
  }
  await loadTeachers()
  resetTeacherForm()
}

teacherForm?.addEventListener('submit', async (event) => {
  event.preventDefault()
  const formData = new FormData(teacherForm)
  const payload = {
    full_name: formData.get('full_name').trim(),
    subject: formData.get('subject').trim(),
    phone: formData.get('phone').trim()
  }
  if (!payload.full_name || !payload.subject || !payload.phone) {
    showToast('Please complete all teacher fields.', 'error')
    return
  }
  try {
    await saveTeacher(payload)
  } catch (error) {
    showToast(error.message, 'error')
  }
})

cancelTeacher?.addEventListener('click', resetTeacherForm)
teacherSearch?.addEventListener('input', applyTeacherFilter)

teacherTableBody?.addEventListener('click', async (event) => {
  const target = event.target.closest('button')
  if (!target) return
  const action = target.dataset.action
  const id = target.dataset.id
  const teacher = teachersCache.find((item) => item.id === id)

  if (action === 'edit' && teacher) {
    editTeacherId = id
    teacherForm.full_name.value = teacher.full_name
    teacherForm.subject.value = teacher.subject
    teacherForm.phone.value = teacher.phone
    teacherForm.querySelector('button[type="submit"]').textContent = 'Update teacher'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (action === 'delete' && teacher) {
    const confirmed = confirm(`Delete ${teacher.full_name} permanently?`)
    if (!confirmed) return
    const { error } = await supabase.from('teachers').delete().eq('id', id)
    if (error) {
      showToast('Failed to delete teacher', 'error')
      return
    }
    showToast('Teacher deleted')
    await loadTeachers()
  }
})

export async function initTeachersPage() {
  const authOk = await redirectIfLoggedOut()
  if (!authOk) return
  bindLogoutButtons()
  await loadTeachers()
}

initTeachersPage()
