
// Add this to your DashboardNew component to validate data uniqueness
const validateDataUniqueness = (data, type) => {
  const ids = data.map(item => item.id).filter(Boolean);
  const uniqueIds = new Set(ids);
  
  if (ids.length !== uniqueIds.size) {
    console.warn(`⚠️ Duplicate IDs found in ${type}:`, ids);
    // Generate unique IDs for items without them
    return data.map((item, index) => ({
      ...item,
      id: item.id || `${type}-${index}-${Date.now()}`
    }));
  }
  
  return data;
};

// Use this function before setting state:
// setDashboardData({
//   ...dashboardData,
//   upcomingAppointments: validateDataUniqueness(upcoming, 'appointment'),
//   recentActivities: validateDataUniqueness(processedActivities, 'activity')
// });
  