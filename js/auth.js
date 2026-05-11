import { supabase } from './supabase.js'

const toastContainer = document.createElement('div')
toastContainer.className = 'toast'
document.body.appendChild(toastContainer)

function showToast(message, type = 'success') {
  toastContainer.textContent = message
  toastContainer.style.background = type === 'error' ? 'rgba(239,68,68,0.95)' : 'rgba(15,23,42,0.95)'
  toastContainer.classList.add('show')
  clearTimeout(window.toastTimeout)
  window.toastTimeout = setTimeout(() => toastContainer.classList.remove('show'), 3200)
}

export async function redirectIfLoggedOut() {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    window.location.href = 'login.html'
    return false
  }
  return true
}

export async function redirectIfLoggedIn() {
  const { data: { session } } = await supabase.auth.getSession()
  if (session) {
    window.location.href = 'dashboard.html'
    return false
  }
  return true
}

export async function handleLogout() {
  const { error } = await supabase.auth.signOut()
  if (error) {
    showToast('Logout failed: ' + error.message, 'error')
    return
  }
  showToast('Logged out successfully')
  setTimeout(() => {
    window.location.href = 'login.html'
  }, 700)
}

export function initLoginForm() {
  const loginForm = document.querySelector('#login-form')
  if (!loginForm) return

  redirectIfLoggedIn()

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault()
    const email = loginForm.email.value.trim()
    const password = loginForm.password.value.trim()

    if (!email || !password) {
      showToast('Please enter both email and password.', 'error')
      return
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      showToast(error.message, 'error')
      return
    }

    showToast('Login successful! Redirecting...')
    setTimeout(() => window.location.href = 'dashboard.html', 900)
  })
}

export function initSignupForm() {
  const signupForm = document.querySelector('#signup-form')
  if (!signupForm) return

  redirectIfLoggedIn()

  signupForm.addEventListener('submit', async (event) => {
    event.preventDefault()
    const fullName = signupForm.full_name.value.trim()
    const email = signupForm.email.value.trim()
    const password = signupForm.password.value.trim()
    const confirmPassword = signupForm['confirm-password'].value.trim()

    if (!fullName || !email || !password || !confirmPassword) {
      showToast('Please fill in all fields.', 'error')
      return
    }

    if (password !== confirmPassword) {
      showToast('Passwords do not match.', 'error')
      return
    }

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName
        }
      }
    })

    if (error) {
      showToast(error.message, 'error')
      return
    }

    showToast('Signup successful! Check your email to confirm your account.')
    setTimeout(() => {
      window.location.href = 'login.html'
    }, 1200)
  })
}

export function bindLogoutButtons() {
  document.querySelectorAll('#logout-btn, #logout-top').forEach((button) => {
    if (button) {
      button.addEventListener('click', (event) => {
        event.preventDefault()
        handleLogout()
      })
    }
  })
}

initLoginForm()
initSignupForm()

export { showToast }
