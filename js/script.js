// Estado global controlado
const DEFAULT_STATE = {
  tasks: [],
  history: [],
  activeTaskId: null,
  settings: {
    vibrationEnabled: true,
    notificationsEnabled: true,
    theme: 'neon'
  }
}

let state = loadState()

// Storage (persistência sem drama)
function saveState() {
  localStorage.setItem("neonTimerState", JSON.stringify(state))
}

function loadState() {
  try {
    const raw = localStorage.getItem("neonTimerState")
    return raw ? JSON.parse(raw) : structuredClone(DEFAULT_STATE)
  } catch (error) {
    console.error("Erro ao carregar estado do localStorage:", error)
    return structuredClone(DEFAULT_STATE)
  }
}

// Utilidades essenciais
function generateId() {
  return crypto.randomUUID()
}

function todayISO() {
  return new Date().toISOString().split("T")[0]
}

// CRUD de tarefas
function createTask({ name, hours = 0, minutes = 0, color }) {
  try {
    const durationSeconds = (hours * 3600) + (minutes * 60)

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      console.error("Nome da tarefa inválido")
      return null
    }

    if (durationSeconds <= 0 || isNaN(durationSeconds)) {
      console.error("Duração da tarefa inválida")
      return null
    }

    if (!Array.isArray(state.tasks)) {
      console.error("Estado das tarefas corrompido")
      return null
    }

    const task = {
      id: generateId(),
      name: name.trim(),
      durationSeconds,
      elapsedSeconds: 0,
      color,
      status: "pending" // pending | running | done
    }

    state.tasks.push(task)
    saveState()
    return task
  } catch (error) {
    console.error("Erro ao criar tarefa:", error)
    return null
  }
}

function startTask(taskId) {
  state.tasks.forEach(t => {
    if (t.status === "running") t.status = "pending"
  })

  const task = state.tasks.find(t => t.id === taskId)
  if (!task || task.status === "done") return

  task.status = "running"
  state.activeTaskId = taskId
  saveState()
}

function pauseTask() {
  const task = getActiveTask()
  if (!task) return

  task.status = "pending"
  state.activeTaskId = null
  saveState()
}

function finishTask(task) {
  task.status = "done"
  state.activeTaskId = null

  state.history.push({
    date: todayISO(),
    taskId: task.id,
    name: task.name,
    totalSeconds: task.elapsedSeconds
  })

  triggerFeedback(task)
  saveState()
}

// Acesso rápido ao que importa
function getActiveTask() {
  try {
    if (!Array.isArray(state.tasks)) {
      console.error("Estado das tarefas corrompido em getActiveTask")
      return null
    }
    return state.tasks.find(t => t.id === state.activeTaskId)
  } catch (error) {
    console.error("Erro ao obter tarefa ativa:", error)
    return null
  }
}

function getTasks() {
  return state.tasks
}

function getHistory() {
  return state.history
}

// Engine do tempo (o coração que bate)
setInterval(() => {
  const task = getActiveTask()
  if (!task) return

  task.elapsedSeconds++

  if (task.elapsedSeconds >= task.durationSeconds) {
    finishTask(task)
  }

  saveState()
  updateTimerUI()
}, 1000)

// Feedback físico (notificação + vibração)
function triggerFeedback(task) {
  if (state.settings.vibrationEnabled && navigator.vibrate) {
    navigator.vibrate([200, 100, 200, 100, 300])
  }

  if (state.settings.notificationsEnabled && "Notification" in window) {
    if (Notification.permission === "granted") {
      new Notification("Tarefa concluída", {
        body: task.name,
        icon: '/favicon.ico'
      })
    }
  }
}

// Reset diário opcional
function resetDay() {
  state.tasks = []
  state.activeTaskId = null
  saveState()
}

// UI Integration
document.addEventListener('DOMContentLoaded', function() {
  initializeUI()
  renderTasks()
  updateClock()
  setupEventListeners()
})

function injectTimerContent() {
  const modal = document.getElementById("timerModal")
  if (!modal) return

  modal.classList.remove("hidden")
  updateTimerUI()
}

function updateTimerUI() {
  const display = document.getElementById("timerDisplay")
  const label = document.getElementById("activeTaskLabel")

  if (!display || !label) return

  const task = getActiveTask()

  if (!task) {
    display.textContent = "00:00:00"
    label.textContent = "Nenhuma tarefa ativa"
    return
  }

  const remaining = task.durationSeconds - task.elapsedSeconds
  display.textContent = formatSeconds(remaining)
  label.textContent = task.name
}

function formatSeconds(total) {
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60

  return [
    h.toString().padStart(2, "0"),
    m.toString().padStart(2, "0"),
    s.toString().padStart(2, "0")
  ].join(":")
}

function renderCharts() {
  const history = getHistory()
  if (!history.length) return
  // chart.js entra aqui depois
}

function updateReportStats() {
  const history = getHistory()
  if (!history.length) return
  // estatísticas simples depois
}

function initializeUI() {
  // Request notification permission
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission()
  }
}

function setupEventListeners() {
  // Task form submission
  const taskForm = document.getElementById('taskForm')
  if (taskForm) {
    taskForm.addEventListener('submit', handleTaskSubmit)
  }

  // Timer controls
  const startBtn = document.getElementById('startTimer')
  const pauseBtn = document.getElementById('pauseTimer')
  const resetBtn = document.getElementById('resetTimer')

  if (startBtn) startBtn.addEventListener('click', handleStartTimer)
  if (pauseBtn) pauseBtn.addEventListener('click', handlePauseTimer)
  if (resetBtn) resetBtn.addEventListener('click', handleResetTimer)

  // Report modal
  const openReport = document.getElementById('openReport')
  const reportModal = document.getElementById('reportModal')
  const closeModal = document.querySelector('.close-modal')

  if (openReport) openReport.addEventListener('click', () => {
    reportModal.style.display = 'block'
    renderCharts()
    updateReportStats()
  })
  if (closeModal) closeModal.addEventListener('click', () => reportModal.style.display = 'none')

  // Clear data
  const clearData = document.getElementById('clearData')
  if (clearData) clearData.addEventListener('click', handleClearData)

  // Timer modal
  const openTimer = document.getElementById('openTimer')
  const timerModal = document.getElementById('timerModal')
  const closeTimerModal = timerModal ? timerModal.querySelector('.close-modal') : null

  if (openTimer) openTimer.addEventListener('click', () => {
    injectTimerContent()
    timerModal.style.display = 'block'
  })
  if (closeTimerModal) closeTimerModal.addEventListener('click', () => timerModal.style.display = 'none')
}

function handleTaskSubmit(e) {
  e.preventDefault()

  const name = document.getElementById('taskName').value.trim()
  const hours = parseInt(document.getElementById('taskHours').value) || 0
  const minutes = parseInt(document.getElementById('taskMinutes').value) || 0
  const seconds = parseInt(document.getElementById('taskSeconds').value) || 0

  if (!name) {
    showNotification('Nome da tarefa é obrigatório!', 'error')
    return
  }

  if (hours === 0 && minutes === 0 && seconds === 0) {
    showNotification('Defina um tempo para a tarefa!', 'error')
    return
  }

  const colors = ['#ff00ff', '#00ffff', '#00ff00', '#ff0080', '#0080ff', '#80ff00']
  const color = colors[Math.floor(Math.random() * colors.length)]

  const task = createTask({ name, hours, minutes, color })

  if (task) {
    renderTasks()
    e.target.reset()
    showNotification('Tarefa adicionada!', 'success')
  } else {
    showNotification('Erro ao criar tarefa!', 'error')
  }
}

function handleStartTimer() {
  const activeTask = getActiveTask()
  if (activeTask) {
    pauseTask()
    updateTimerControls()
  } else {
    const pendingTasks = state.tasks.filter(t => t.status === 'pending')
    if (pendingTasks.length > 0) {
      startTask(pendingTasks[0].id)
      updateTimerControls()
    }
  }
}

function handlePauseTimer() {
  pauseTask()
  updateTimerControls()
}

function handleResetTimer() {
  const activeTask = getActiveTask()
  if (activeTask) {
    activeTask.elapsedSeconds = 0
    pauseTask()
    updateTimerControls()
    renderTasks()
  }
}

function handleClearData() {
  if (confirm('Tem certeza que deseja limpar todos os dados?')) {
    state = structuredClone(DEFAULT_STATE)
    saveState()
    renderTasks()
    updateStats()
    showNotification('Dados limpos!', 'info')
  }
}

function renderTasks() {
  const tasksList = document.getElementById('tasksList')
  if (!tasksList) return

  const tasks = getTasks()
  if (tasks.length === 0) {
    tasksList.innerHTML = '<p style="text-align: center; color: #666;">Nenhuma tarefa</p>'
    return
  }

  tasksList.innerHTML = tasks.map(task => `
    <div class="task-item ${task.status}" style="border-left-color: ${task.color}">
      <div class="task-info">
        <h4>${task.name}</h4>
        <span class="task-time">${formatTime(task.elapsedSeconds)} / ${formatTime(task.durationSeconds)}</span>
      </div>
      <div class="task-actions">
        ${task.status === 'pending' ? `<button onclick="startTask('${task.id}')" class="btn-small start">▶</button>` : ''}
        ${task.status === 'running' ? `<button onclick="pauseTask()" class="btn-small pause">⏸</button>` : ''}
        <button onclick="deleteTask('${task.id}')" class="btn-small delete">🗑</button>
      </div>
    </div>
  `).join('')

  updateTimerControls()
}

function deleteTask(taskId) {
  if (confirm('Excluir esta tarefa?')) {
    state.tasks = state.tasks.filter(t => t.id !== taskId)
    if (state.activeTaskId === taskId) {
      state.activeTaskId = null
    }
    saveState()
    renderTasks()
    updateStats()
  }
}

function updateTimerControls() {
  const activeTask = getActiveTask()
  const startBtn = document.getElementById('startTimer')
  const pauseBtn = document.getElementById('pauseTimer')
  const resetBtn = document.getElementById('resetTimer')

  if (startBtn) {
    startBtn.textContent = activeTask ? 'Pausar' : 'Iniciar'
    startBtn.className = `btn-neon ${activeTask ? 'pause' : 'start'}`
  }

  if (pauseBtn) pauseBtn.disabled = !activeTask
  if (resetBtn) resetBtn.disabled = !activeTask
}

function updateClock() {
  const activeTask = getActiveTask()
  const taskName = document.querySelector('.task-name')
  const hoursMinutes = document.querySelector('.hours-minutes')
  const seconds = document.querySelector('.seconds')

  if (taskName) {
    taskName.textContent = activeTask ? activeTask.name : 'Nenhuma Tarefa'
  }

  if (activeTask) {
    const remaining = activeTask.durationSeconds - activeTask.elapsedSeconds
    const hrs = Math.floor(remaining / 3600)
    const mins = Math.floor((remaining % 3600) / 60)
    const secs = remaining % 60

    if (hoursMinutes) hoursMinutes.textContent = `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`
    if (seconds) seconds.textContent = secs.toString().padStart(2, '0')

    updateProgressBar(activeTask)
  } else {
    if (hoursMinutes) hoursMinutes.textContent = '00:00'
    if (seconds) seconds.textContent = '00'
  }

  updateStats()
}

function updateProgressBar(task) {
  const progress = task.elapsedSeconds / task.durationSeconds
  const circumference = 2 * Math.PI * 130
  const offset = circumference - (progress * circumference)

  const progressRing = document.querySelector('.progress-ring-fill')
  if (progressRing) {
    progressRing.style.strokeDashoffset = offset
    progressRing.style.stroke = task.color
  }
}

function updateStats() {
  const totalTime = document.getElementById('totalTime')
  const completedTasks = document.getElementById('completedTasks')
  const productivity = document.getElementById('productivity')

  const totalSeconds = state.tasks.reduce((sum, task) => sum + task.elapsedSeconds, 0)
  const completed = state.tasks.filter(t => t.status === 'done').length
  const totalTasks = state.tasks.length
  const prodPercent = totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0

  if (totalTime) totalTime.textContent = formatTime(totalSeconds)
  if (completedTasks) completedTasks.textContent = completed
  if (productivity) productivity.textContent = `${prodPercent}%`
}

function formatTime(seconds) {
  const hrs = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

function showNotification(message, type = 'info') {
  const notification = document.getElementById('notification')
  if (notification) {
    notification.textContent = message
    notification.className = `notification ${type}`
    notification.classList.add('show')
    setTimeout(() => {
      notification.classList.remove('show')
    }, 3000)
  }
}

// Update clock every second
setInterval(updateClock, 1000)

// Make functions global for onclick handlers
window.startTask = startTask
window.pauseTask = pauseTask
window.deleteTask = deleteTask
