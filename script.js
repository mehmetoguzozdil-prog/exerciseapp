// State Management
let activities = JSON.parse(localStorage.getItem('ayci_planner_activities')) || {};
let weekNames = JSON.parse(localStorage.getItem('ayci_week_names')) || {};
let currentViewWeek = null;

const intervals = ['Morning', 'Noon', 'Evening'];
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// DOM Elements  
const weekHub = document.getElementById('week-hub');
const weekHubGrid = document.getElementById('week-hub-grid');
const plannerView = document.getElementById('planner-view');
const weekGrid = document.getElementById('week-grid');
const backBtn = document.getElementById('back-to-hub');
const weekStatsDisplay = document.getElementById('week-stats-display');
const weeklyTotalEl = document.getElementById('weekly-total');

// Modals
const activityModal = document.getElementById('activity-modal');
const completionModal = document.getElementById('completion-modal');
const deleteModal = document.getElementById('delete-modal');

const closeActivityModalBtn = document.getElementById('close-modal');
const closeCompletionModalBtn = document.getElementById('close-completion-modal');
const closeDeleteModalBtn = document.getElementById('close-delete-modal');

const saveActivityBtn = document.getElementById('save-activity');
const saveCompletionBtn = document.getElementById('save-completion');
const cancelDeleteBtn = document.getElementById('cancel-delete');
const confirmDeleteBtn = document.getElementById('confirm-delete');

// Helper Functions
function getStartOfWeek(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const newDate = new Date(d.setDate(diff));
    newDate.setHours(0, 0, 0, 0);
    return newDate;
}

function formatDate(date) {
    return date.toISOString().split('T')[0];
}

function getWeekRangeLabel(startDateStr) {
    const start = new Date(startDateStr);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    const options = { month: 'short', day: 'numeric' };
    return `${start.toLocaleDateString('en-US', options)} - ${end.toLocaleDateString('en-US', options)}`;
}

function getWeekNumber(d) {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    var weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return weekNo;
}

function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

function saveData() {
    localStorage.setItem('ayci_planner_activities', JSON.stringify(activities));
}

function saveWeekNames() {
    localStorage.setItem('ayci_week_names', JSON.stringify(weekNames));
}

// --- Week Hub Logic ---
function generateWeeksForYear() {
    const weeks = [];
    // Start from December 1, 2025 (Monday)
    const start = new Date(2025, 11, 1); // Month is 0-indexed, so 11 = December
    const end = new Date(2026, 11, 31); // Through end of 2026

    let current = getStartOfWeek(start);

    while (current <= end) {
        weeks.push(formatDate(current));
        current.setDate(current.getDate() + 7);
    }
    return weeks;
}

function editWeekName(weekStart, currentName) {
    const newName = prompt('Enter week name:', currentName);
    if (newName !== null && newName.trim() !== '') {
        weekNames[weekStart] = newName.trim();
        saveWeekNames();
        renderWeekHub();
    }
}

function renderWeekHub() {
    weekHubGrid.innerHTML = '';
    const weeks = generateWeeksForYear();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const currentWeekStart = formatDate(getStartOfWeek(today));

    weeks.forEach(weekStart => {
        const isCurrent = weekStart === currentWeekStart;
        const weekName = weekNames[weekStart] || `Week ${getWeekNumber(new Date(weekStart))}`;

        let totalCals = 0;
        let completedCount = 0;
        let totalCount = 0;

        for (let i = 0; i < 7; i++) {
            const d = new Date(weekStart);
            d.setDate(d.getDate() + i);
            const dStr = formatDate(d);

            if (activities[dStr]) {
                Object.values(activities[dStr]).forEach(list => {
                    list.forEach(act => {
                        totalCount++;
                        if (act.completed) {
                            completedCount++;
                            totalCals += (act.calories || 0);
                        }
                    });
                });
            }
        }

        const card = document.createElement('div');
        card.className = `week-card ${isCurrent ? 'current-week' : ''}`;

        card.innerHTML = `
            <div class="week-card-header">
                <span class="week-number editable-name" title="Click to edit name">${weekName}</span>
                ${isCurrent ? '<i class="ri-calendar-check-line week-status-icon"></i>' : ''}
            </div>
            <div class="week-date-range">${getWeekRangeLabel(weekStart)}</div>
            <div class="week-stats-preview">
                <i class="ri-fire-line"></i> ${totalCals} kcal
                <span style="margin: 0 8px">•</span>
                <i class="ri-checkbox-circle-line"></i> ${completedCount}/${totalCount}
            </div>
        `;

        // Click on name to edit
        const nameEl = card.querySelector('.editable-name');
        nameEl.onclick = (e) => {
            e.stopPropagation();
            editWeekName(weekStart, weekName);
        };

        // Click on card to open week
        card.onclick = () => openWeek(weekStart);

        weekHubGrid.appendChild(card);
    });
}

// --- Planner View Logic ---
function openWeek(weekStart) {
    currentViewWeek = weekStart;
    weekHub.classList.add('hidden');
    plannerView.classList.remove('hidden');
    backBtn.classList.remove('hidden');
    weekStatsDisplay.classList.remove('hidden');
    renderPlanner(weekStart);
}

function closePlanner() {
    currentViewWeek = null;
    plannerView.classList.add('hidden');
    weekHub.classList.remove('hidden');
    backBtn.classList.add('hidden');
    weekStatsDisplay.classList.add('hidden');
    renderWeekHub();
}

backBtn.onclick = closePlanner;

function renderPlanner(weekStart) {
    weekGrid.innerHTML = '';
    let weeklyCalories = 0;

    for (let i = 0; i < 7; i++) {
        const dayDate = new Date(weekStart);
        dayDate.setDate(dayDate.getDate() + i);
        const dateStr = formatDate(dayDate);
        const dayName = days[i];

        let dailyCalories = 0;
        if (activities[dateStr]) {
            Object.values(activities[dateStr]).forEach(intervalList => {
                intervalList.forEach(act => {
                    if (act.completed) {
                        dailyCalories += (act.calories || 0);
                    }
                });
            });
        }
        weeklyCalories += dailyCalories;

        const dayCard = document.createElement('div');
        dayCard.className = 'day-card';
        dayCard.innerHTML = `
            <div class="day-header">
                <span class="day-name">${dayName}</span>
                <span class="day-total">${dailyCalories} kcal</span>
            </div>
        `;

        intervals.forEach(interval => {
            const section = document.createElement('div');
            section.className = 'interval-section';

            const title = document.createElement('div');
            title.className = 'interval-title';
            let icon = 'ri-sun-line';
            if (interval === 'Noon') icon = 'ri-sun-foggy-line';
            if (interval === 'Evening') icon = 'ri-moon-line';
            title.innerHTML = `<i class="${icon}"></i> ${interval}`;
            section.appendChild(title);

            const list = document.createElement('div');
            list.className = 'activity-list';

            const dayActivities = activities[dateStr] && activities[dateStr][interval] ? activities[dateStr][interval] : [];

            dayActivities.forEach(act => {
                const item = document.createElement('div');
                item.className = `activity-item ${act.completed ? 'completed' : ''}`;

                const calDisplay = act.completed ? `${act.calories} kcal` : 'Planned';

                // Create checkbox wrapper
                const checkboxWrapper = document.createElement('div');
                checkboxWrapper.className = 'checkbox-wrapper';
                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.className = 'custom-checkbox';
                checkbox.checked = act.completed;
                checkbox.onchange = () => handleCheck(dateStr, interval, act.id, checkbox);
                checkboxWrapper.appendChild(checkbox);

                // Create activity details
                const detailsDiv = document.createElement('div');
                detailsDiv.className = 'activity-details';
                const activityText = document.createElement('span');
                activityText.className = 'activity-text';
                activityText.textContent = act.name;
                const activityCals = document.createElement('span');
                activityCals.className = 'activity-cals';
                activityCals.textContent = calDisplay;
                detailsDiv.appendChild(activityText);
                detailsDiv.appendChild(activityCals);

                // Create delete button
                const deleteBtn = document.createElement('button');
                deleteBtn.className = 'delete-btn';
                deleteBtn.innerHTML = '<i class="ri-delete-bin-line"></i>';
                deleteBtn.onclick = (e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    openDeleteModal(dateStr, interval, act.id);
                };

                // Append all elements
                item.appendChild(checkboxWrapper);
                item.appendChild(detailsDiv);
                item.appendChild(deleteBtn);

                list.appendChild(item);
            });

            section.appendChild(list);

            const addBtn = document.createElement('button');
            addBtn.className = 'add-btn';
            addBtn.textContent = '+ Add Activity';
            addBtn.onclick = () => openActivityModal(dateStr, interval);
            section.appendChild(addBtn);

            dayCard.appendChild(section);
        });

        weekGrid.appendChild(dayCard);
    }

    animateValue(weeklyTotalEl, parseInt(weeklyTotalEl.textContent) || 0, weeklyCalories, 500);
}

function animateValue(obj, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        obj.innerHTML = Math.floor(progress * (end - start) + start) + " kcal";
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

// --- Activity Modal Logic ---
let currentModalTarget = { date: null, interval: null };

function openActivityModal(date, interval) {
    currentModalTarget = { date, interval };
    document.getElementById('activity-name').value = '';
    activityModal.classList.add('active');
    setTimeout(() => document.getElementById('activity-name').focus(), 100);
}

closeActivityModalBtn.onclick = () => activityModal.classList.remove('active');

saveActivityBtn.onclick = () => {
    const name = document.getElementById('activity-name').value;
    if (!name) return alert('Please enter an activity name');

    const { date, interval } = currentModalTarget;

    if (!activities[date]) activities[date] = {};
    if (!activities[date][interval]) activities[date][interval] = [];

    activities[date][interval].push({
        id: generateId(),
        name,
        calories: 0,
        completed: false
    });

    saveData();
    renderPlanner(currentViewWeek);
    activityModal.classList.remove('active');
};

// --- Completion Modal Logic ---
let currentCompletionTarget = { date: null, interval: null, id: null, checkbox: null };

function handleCheck(date, interval, id, checkbox) {
    const list = activities[date][interval];
    const activity = list.find(a => a.id === id);

    if (checkbox.checked) {
        currentCompletionTarget = { date, interval, id, checkbox };
        document.getElementById('completion-calories').value = '';
        completionModal.classList.add('active');
        setTimeout(() => document.getElementById('completion-calories').focus(), 100);
    } else {
        if (confirm('Mark as incomplete? Calories will be reset.')) {
            activity.completed = false;
            activity.calories = 0;
            saveData();
            renderPlanner(currentViewWeek);
        } else {
            checkbox.checked = true;
        }
    }
}

closeCompletionModalBtn.onclick = () => {
    completionModal.classList.remove('active');
    if (currentCompletionTarget.checkbox) {
        currentCompletionTarget.checkbox.checked = false;
    }
};

saveCompletionBtn.onclick = () => {
    const cals = document.getElementById('completion-calories').value;
    if (!cals) return alert('Please enter calories burned');

    const { date, interval, id } = currentCompletionTarget;
    const activity = activities[date][interval].find(a => a.id === id);

    activity.completed = true;
    activity.calories = parseInt(cals);

    saveData();
    renderPlanner(currentViewWeek);
    completionModal.classList.remove('active');
};

// --- Delete Modal Logic ---
let currentDeleteTarget = { date: null, interval: null, id: null };

function openDeleteModal(date, interval, id) {
    currentDeleteTarget = { date, interval, id };
    deleteModal.classList.add('active');
}

function closeDeleteModal() {
    deleteModal.classList.remove('active');
    currentDeleteTarget = { date: null, interval: null, id: null };
}

closeDeleteModalBtn.onclick = closeDeleteModal;
cancelDeleteBtn.onclick = closeDeleteModal;

confirmDeleteBtn.onclick = () => {
    const { date, interval, id } = currentDeleteTarget;
    activities[date][interval] = activities[date][interval].filter(a => a.id !== id);
    saveData();
    renderPlanner(currentViewWeek);
    closeDeleteModal();
};

// Init
renderWeekHub();
