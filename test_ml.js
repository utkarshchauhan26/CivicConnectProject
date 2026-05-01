const { spawn } = require('child_process');
const path = require('path');

function testPipeline(text) {
  return new Promise((resolve) => {
    const pythonScript = path.join(__dirname, 'backend', 'main_pipeline.py');
    const pythonProcess = spawn('python', [pythonScript]);
    
    let dataString = '';
    
    pythonProcess.stdin.write(JSON.stringify({ text }));
    pythonProcess.stdin.end();
    
    pythonProcess.stdout.on('data', (data) => {
      dataString += data.toString();
    });
    
    pythonProcess.on('close', () => {
      console.log(`\nTest Input: "${text}"`);
      console.log(`ML Output:`, dataString.trim());
      resolve();
    });
  });
}

function testSchemes(profile) {
  return new Promise((resolve) => {
    const pythonScript = path.join(__dirname, 'backend', 'recommend_api.py');
    const pythonProcess = spawn('python', [pythonScript]);
    
    let dataString = '';
    
    pythonProcess.stdin.write(JSON.stringify(profile));
    pythonProcess.stdin.end();
    
    pythonProcess.stdout.on('data', (data) => {
      dataString += data.toString();
    });
    
    pythonProcess.on('close', () => {
      console.log(`\nTest Profile:`, profile);
      try {
        const result = JSON.parse(dataString);
        console.log(`ML Scheme Recommendations:`);
        result.schemes.slice(0, 3).forEach((s, i) => {
          console.log(`  ${i+1}. ${s.name} (Match: ${(s.score * 100).toFixed(1)}%)`);
        });
      } catch(e) {
        console.log('Error parsing JSON output:', dataString);
      }
      resolve();
    });
  });
}

async function runTests() {
  console.log("=== TESTING COMPLAINT CLASSIFIER & ABUSE FILTER ===");
  // Test clean complaint
  await testPipeline("There are massive potholes on main street causing traffic delays.");
  
  // Test mild complaint
  await testPipeline("The system is very slow and bad.");
  
  // Test severe abuse (using fallback word from abuse_detector.py)
  await testPipeline("You guys are all chutiya doing nothing.");

  console.log("\n=== TESTING SCHEME RECOMMENDER ===");
  await testSchemes({
    age: 23,
    category: "OBC",
    annualIncome: 50000,
    state: "Bihar",
    isBPL: false
  });
}

runTests();
