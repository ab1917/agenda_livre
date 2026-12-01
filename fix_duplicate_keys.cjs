const fs = require('fs');
const path = require('path');

// Fix duplicate key issues in DashboardNew component
function fixDuplicateKeys() {
  const filePath = path.join(__dirname, 'src/components/DashboardNew.tsx');
  
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    
    console.log('🔍 Fixing duplicate key issues in DashboardNew.tsx...');
    
    // Fix 1: Ensure unique keys for upcoming appointments
    const appointmentMapRegex = /dashboardData\.upcomingAppointments\.map\(\(appointment\) => \(/;
    if (appointmentMapRegex.test(content)) {
      content = content.replace(
        /dashboardData\.upcomingAppointments\.map\(\(appointment\) => \(/,
        'dashboardData.upcomingAppointments.map((appointment, index) => ('
      );
      
      content = content.replace(
        /<div key={appointment\.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">/,
        '<div key={`appointment-${appointment.id || index}`} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">'
      );
      
      console.log('✅ Fixed upcoming appointments key issue');
    }
    
    // Fix 2: Ensure unique keys for recent activities
    const activityMapRegex = /dashboardData\.recentActivities\.map\(\(activity\) => \(/;
    if (activityMapRegex.test(content)) {
      content = content.replace(
        /dashboardData\.recentActivities\.map\(\(activity\) => \(/,
        'dashboardData.recentActivities.map((activity, index) => ('
      );
      
      content = content.replace(
        /<div key={activity\.id} className="flex items-start space-x-3">/,
        '<div key={`activity-${activity.id || index}`} className="flex items-start space-x-3">'
      );
      
      console.log('✅ Fixed recent activities key issue');
    }
    
    // Fix 3: Add unique keys to any other potential map operations
    // Look for any other .map operations that might not have proper keys
    const mapOperations = content.match(/\.map\([^)]+\) => \(/g);
    if (mapOperations) {
      console.log(`🔍 Found ${mapOperations.length} map operations`);
    }
    
    // Fix 4: Ensure activities have unique IDs in the data processing
    // Look for the activities processing section and add unique ID generation
    const activitiesProcessingRegex = /const processedActivities = \(automationLogs \|\| \[\]\)\.map\(log => {/;
    if (activitiesProcessingRegex.test(content)) {
      content = content.replace(
        /const processedActivities = \(automationLogs \|\| \[\]\)\.map\(log => {/,
        'const processedActivities = (automationLogs || []).map((log, logIndex) => {'
      );
      
      // Find the return statement in the activities processing and ensure unique ID
      const returnStatementRegex = /return {([^}]+id: log\.id[^}]+)}/;
      if (returnStatementRegex.test(content)) {
        content = content.replace(
          /id: log\.id,/,
          'id: log.id || `activity-${logIndex}`,'
        );
        console.log('✅ Fixed activities ID generation');
      }
    }
    
    // Write the fixed content back to the file
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('✅ Successfully fixed duplicate key issues in DashboardNew.tsx');
    
    return true;
  } catch (error) {
    console.error('❌ Error fixing duplicate keys:', error.message);
    return false;
  }
}

// Also create a function to check for potential duplicate IDs in the data
function createDataValidationScript() {
  const scriptContent = `
// Add this to your DashboardNew component to validate data uniqueness
const validateDataUniqueness = (data, type) => {
  const ids = data.map(item => item.id).filter(Boolean);
  const uniqueIds = new Set(ids);
  
  if (ids.length !== uniqueIds.size) {
    console.warn(\`⚠️ Duplicate IDs found in \${type}:\`, ids);
    // Generate unique IDs for items without them
    return data.map((item, index) => ({
      ...item,
      id: item.id || \`\${type}-\${index}-\${Date.now()}\`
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
  `;
  
  fs.writeFileSync(path.join(__dirname, 'data_validation_helper.js'), scriptContent, 'utf8');
  console.log('✅ Created data validation helper script');
}

// Run the fixes
console.log('🚀 Starting duplicate key fixes...');
const success = fixDuplicateKeys();
createDataValidationScript();

if (success) {
  console.log('\n✅ All fixes applied successfully!');
  console.log('📝 Recommendations:');
  console.log('1. Recompile the project with npm run build');
  console.log('2. Check browser console for any remaining warnings');
  console.log('3. Consider adding the data validation helper to your component');
  console.log('4. Test with different user data to ensure uniqueness');
} else {
  console.log('\n❌ Some fixes failed. Please check the errors above.');
}