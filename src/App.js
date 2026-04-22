import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';
import * as faceapi from 'face-api.js';
import './App.css';

function App() {
  const [isDetected, setIsDetected] = useState(false);
  const webcamRef = useRef(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [status, setStatus] = useState("OFFLINE");
  const [logs, setLogs] = useState([]);
  const [studentId, setStudentId] = useState("");

  useEffect(() => {
    const loadModels = async () => {
      const MODEL_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights';
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      ]);
      setModelsLoaded(true);
      setStatus("SCANNING");
    };
    loadModels();
  }, []);

  const addLog = (message) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prevLogs => [{ time: timestamp, msg: message }, ...prevLogs].slice(0, 10));
  };

  const handleDetection = () => {
  let lastLogTime = 0;

  setInterval(async () => {
    // 1. ADD THIS SAFETY CHECK AT THE VERY TOP OF THE LOOP
    if (!modelsLoaded) return; 

    if (webcamRef.current && webcamRef.current.video.readyState === 4) {
      const video = webcamRef.current.video;
      
      try {
        const detections = await faceapi.detectAllFaces(video, new faceapi.TinyFaceDetectorOptions());
        
        if (detections.length > 0) {
          setStatus("FACE_RECOGNIZED");
          setIsDetected(true);
          
          const now = Date.now();
          if (now - lastLogTime > 5000) {
            addLog("STUDENT_ID: 204921 - PRESENT");
            lastLogTime = now;
          }
        } else {
          setStatus("SEARCHING...");
          setIsDetected(false);
        }
      } catch (err) {
        // This catches the error if it tries to run during a page refresh
        console.warn("AI processing skip:", err);
      }
    }
  }, 1000);
};

  const downloadReport = () => {
    if (logs.length === 0) {
      alert("No attendance data to export.");
      return;
    }
    const reportContent = logs.map(log => `[${log.time}] ${log.msg}`).join('\n');
    const element = document.createElement("a");
    const file = new Blob([`RAVENSBOURNE ATTENDANCE REPORT\nGenerated: ${new Date().toLocaleDateString()}\n--------------------------\n${reportContent}`], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `attendance_report.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const resetSession = () => {
    if(window.confirm("Clear all attendance data?")) {
      setLogs([]);
      setStatus("SCANNING");
    }
  };

  return (
    <div className="container">
      {/* Updated Header without Headcount */}
      <div className="nav-header">
        <div className="logo-section">
          <img src="/ravensbourne-logo.png" alt="Ravensbourne Logo" className="university-logo" />
          <div className="system-title">
            <h1>Attendance<br/>Verification</h1>
          </div>
        </div>
        
        <div className="system-meta">
          <div className="meta-id">TERMINAL_ID: RAV-01</div>
          <div className="status-indicator">
            <span className="blink">●</span> SYSTEM_ACTIVE
          </div>
        </div>
      </div>

      <div className="main-content">
        <div className="manual-entry">
          <div className="log-header">MANUAL_CHECK_IN</div>
          <div className="input-group">
            <input 
              type="text" 
              placeholder="ENTER_STUDENT_ID" 
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
            />
            <button onClick={() => {
              if(studentId) {
                addLog(`ID: ${studentId}`);
                setStudentId(""); 
              }
            }}>SUBMIT</button>
            <button className="reset-btn" onClick={resetSession}>RESET_SESSION</button>
          </div>
        </div>

        <div className={`video-frame ${isDetected ? 'detected' : ''}`}>
          <Webcam ref={webcamRef} onPlay={handleDetection} style={{ width: '640px', height: '480px', display: 'block' }} />
        </div>

        <div className="log-container">
          <div className="log-header">LIVE_ATTENDANCE_LOG</div>
          <div className="log-body">
            {logs.length === 0 && <div style={{color: '#444'}}>NO_DATA_YET...</div>}
            {logs.map((log, index) => (
              <div key={index} className="log-entry">
                <span className="log-time">[{log.time}]</span>
                <span>{log.msg}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="status-box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <div>
            <div className="status-label">System Status</div>
            <div className="status-text">{status}</div>
          </div>
          <button className="export-btn" onClick={downloadReport}>GENERATE_REPORT (.TXT)</button>
        </div>
      </div>
    </div>
  );
}

export default App;