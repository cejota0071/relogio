function renderCharts() {
    const ctx1 = document.getElementById('timeChart');
    const ctx2 = document.getElementById('categoryChart');

    if (!ctx1 || !ctx2) return;

    // Clear existing charts to prevent memory leaks
    if (window.timeChart) window.timeChart.destroy();
    if (window.categoryChart) window.categoryChart.destroy();

    const tasks = getTasks();
    const history = getHistory();

    // Dados para gráfico de tempo das tarefas
    const timeData = {
        labels: tasks.map(t => t.name.length > 15 ? t.name.substring(0, 15) + '...' : t.name),
        datasets: [{
            label: 'Tempo (minutos)',
            data: tasks.map(t => Math.round(t.elapsedSeconds / 60 * 100) / 100),
            backgroundColor: tasks.map(t => t.color),
            borderColor: '#ffffff',
            borderWidth: 2
        }]
    };

    // Dados para gráfico de histórico por data
    const historyByDate = {};
    history.forEach(entry => {
        if (!historyByDate[entry.date]) {
            historyByDate[entry.date] = 0;
        }
        historyByDate[entry.date] += entry.totalSeconds;
    });

    const sortedDates = Object.keys(historyByDate).sort();
    const categoryData = {
        labels: sortedDates,
        datasets: [{
            label: 'Tempo Total (minutos)',
            data: sortedDates.map(date => Math.round(historyByDate[date] / 60 * 100) / 100),
            backgroundColor: '#00ffff',
            borderColor: '#ffffff',
            borderWidth: 2,
            fill: true
        }]
    };

    // Configurações dos gráficos
    window.timeChart = new Chart(ctx1.getContext('2d'), {
        type: 'bar',
        data: timeData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Tempo por Tarefa'
                },
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#ffffff'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: '#ffffff'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            }
        }
    });

    window.categoryChart = new Chart(ctx2.getContext('2d'), {
        type: 'line',
        data: categoryData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Histórico Diário'
                },
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#ffffff'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: '#ffffff'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            }
        }
    });
}

// Função para gerar relatório
function generateReport() {
    const tasks = getTasks();
    const history = getHistory();

    const completedTasks = tasks.filter(t => t.status === 'done');
    const totalTime = completedTasks.reduce((sum, task) => sum + task.elapsedSeconds, 0);

    return {
        totalTasks: tasks.length,
        completedTasks: completedTasks.length,
        totalTime: formatTime(totalTime),
        productivity: tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0,
        averageTime: completedTasks.length > 0 ? formatTime(totalTime / completedTasks.length) : '0:00:00'
    };
}

// Função auxiliar para formatar tempo
function formatTime(seconds) {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// Função para atualizar estatísticas do relatório
function updateReportStats() {
    const report = generateReport();
    const summaryStats = document.getElementById('summaryStats');

    if (summaryStats) {
        summaryStats.innerHTML = `
            <div class="stat-item">
                <strong>Total de Tarefas:</strong> ${report.totalTasks}
            </div>
            <div class="stat-item">
                <strong>Concluídas:</strong> ${report.completedTasks}
            </div>
            <div class="stat-item">
                <strong>Tempo Total:</strong> ${report.totalTime}
            </div>
            <div class="stat-item">
                <strong>Produtividade:</strong> ${report.productivity}%
            </div>
            <div class="stat-item">
                <strong>Tempo Médio:</strong> ${report.averageTime}
            </div>
        `;
    }
}

// Função para exportar dados CSV
function exportCSV() {
    const history = getHistory();
    let csv = 'Data,Tarefa,Tempo Total\n';

    history.forEach(entry => {
        csv += `${entry.date},${entry.name},${entry.totalSeconds}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'timer-report.csv';
    a.click();
    window.URL.revokeObjectURL(url);
}

// Função para exportar PDF (simplificada)
function exportPDF() {
    alert('Funcionalidade de exportação PDF será implementada em breve!');
}

// Tornar funções globais
window.renderCharts = renderCharts;
window.generateReport = generateReport;
window.updateReportStats = updateReportStats;
window.exportCSV = exportCSV;
window.exportPDF = exportPDF;
