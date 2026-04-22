import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';
import * as faceapi from 'face-api.js';
import './App.css';

function App() {
  const [isDetected, setIsDetected] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [status, setStatus] = useState("LOADING_MODELS...");
  const [logs, setLogs] = useState([]);
  const [studentIdInput, setStudentIdInput] = useState("");
  const [gallery, setGallery] = useState([]);
  
  
  const [selectedClass, setSelectedClass] = useState("Full Stack Development");
  const availableClasses = ["Full Stack Development", "Work Based Learning", "Computer Vision"];

  const webcamRef = useRef(null);
  const lastLogTimeRef = useRef(0);

  const fetchGallery = async () => {
    try {
      const response = await fetch('http://127.0.0.1:8000/api/students/');
      const data = await response.json();
      const formatted = data.map(s => ({
        id: s.id,
        student_id: s.student_id,
        name: s.name,
        course: s.course,
        descriptor: new Float32Array(s.face_encoding)
      })).filter(s => s.descriptor.length > 0);
      setGallery(formatted);
    } catch (err) {
      console.error("Failed to fetch gallery:", err);
    }
  };

  useEffect(() => {
    const loadModels = async () => {
      const MODEL_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights';
      try {
        await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
        await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
        await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
        await fetchGallery();
        setModelsLoaded(true);
        setStatus("SCANNING");
      } catch (err) {
        setStatus("MODEL_LOAD_ERROR");
        console.error(err);
      }
    };
    loadModels();
  }, []);

  useEffect(() => {
    let interval;
    if (modelsLoaded && gallery.length > 0) {
      interval = setInterval(async () => {
        if (webcamRef.current?.video?.readyState === 4) {
          const video = webcamRef.current.video;
          try {
            const detections = await faceapi
              .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
              .withFaceLandmarks()
              .withFaceDescriptors();

            if (detections.length > 0) {
              const labeledDescriptors = gallery.map(s => 
                new faceapi.LabeledFaceDescriptors(s.name, [s.descriptor])
              );
              const faceMatcher = new faceapi.FaceMatcher(labeledDescriptors, 0.6);

              let matchFound = false;
              detections.forEach(fd => {
                const bestMatch = faceMatcher.findBestMatch(fd.descriptor);
                if (bestMatch.label !== "unknown") {
                  matchFound = true;
                  const student = gallery.find(s => s.name === bestMatch.label);
                  
                  setStatus(`MATCH: ${bestMatch.label} (${student?.course || 'Student'})`);
                  setIsDetected(true);

                  if (Date.now() - lastLogTimeRef.current > 8000) {
                    const logMsg = `CLASS: ${selectedClass} | ID: ${student?.student_id} - ${bestMatch.label} - VERIFIED`;
                    addLog(logMsg, student.id);
                    lastLogTimeRef.current = Date.now();
                  }
                }
              });

              if (!matchFound) {
                setStatus("UNKNOWN_USER");
                setIsDetected(false);
              }
            } else {
              setStatus("SEARCHING...");
              setIsDetected(false);
            }
          } catch (e) { }
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [modelsLoaded, gallery, selectedClass]); 

  const addLog = async (message, dbId = 1) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [{ time: timestamp, msg: message }, ...prev].slice(0, 10));
    try {
        await fetch('http://127.0.0.1:8000/api/records/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ student: dbId, status: "PRESENT" }),
        });
    } catch (err) { console.error("Log error:", err); }
  };

  const enrollMe = async () => {
    if (!webcamRef.current?.video) return;
    const name = prompt("Enter Student Full Name:");
    const sID = prompt("Enter Student University ID:");
    const course = prompt("Enter Course Name:");
    if (!name || !sID || !course) return;

    setStatus("CAPTURING_FACE...");
    try {
      const detection = await faceapi
        .detectSingleFace(webcamRef.current.video, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (detection) {
        const studentData = {
          name, student_id: sID, course,
          face_encoding: Array.from(detection.descriptor)
        };
        const response = await fetch('http://127.0.0.1:8000/api/students/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(studentData),
        });
        if (response.ok) { alert("Enrolled!"); fetchGallery(); }
      }
    } catch (err) { console.error(err); }
    setStatus("SCANNING");
  };

  const downloadReport = () => {
    if (logs.length === 0) return alert("No data.");
    const reportContent = logs.map(log => `[${log.time}] ${log.msg}`).join('\n');
    const file = new Blob([`REPORT - ${selectedClass}\n${reportContent}`], { type: 'text/plain' });
    const element = document.createElement("a");
    element.href = URL.createObjectURL(file);
    element.download = `attendance_${selectedClass.replace(/\s+/g, '_')}.txt`;
    element.click();
  };

  return (
    <div className="container">
      <div className="nav-header">
        <div className="logo-section">
          <img src="/ravensbourne-logo.png" alt="Logo" className="university-logo" />
          <div className="system-title"><h1>Attendance<br/>Verification</h1></div>
        </div>
        <div className="system-meta">
          <div className="meta-id">TERMINAL: RAV-01</div>
          <div className="status-indicator"><span className="blink">●</span> {selectedClass.toUpperCase()}</div>
        </div>
      </div>

      <div className="main-content">
        <div className="manual-entry">
          <div className="log-header">SESSION_SELECT</div>
          <div className="class-selector" style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
            {availableClasses.map(c => (
              <button 
                key={c} 
                className={`class-btn ${selectedClass === c ? 'active' : ''}`}
                onClick={() => setSelectedClass(c)}
                style={{
                   padding: '8px', 
                   fontSize: '10px', 
                   textAlign: 'left',
                   backgroundColor: selectedClass === c ? '#61dafb' : '#222',
                   color: selectedClass === c ? '#000' : '#fff',
                   border: 'none',
                   cursor: 'pointer'
                }}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="log-header" style={{marginTop: '10px'}}>CONTROL_PANEL</div>
          <div className="input-group">
            <input type="text" placeholder="MANUAL_ID" value={studentIdInput} onChange={(e) => setStudentIdInput(e.target.value)} />
            <button onClick={() => { if(studentIdInput) { addLog(`[MANUAL] ID: ${studentIdInput} - CLASS: ${selectedClass}`); setStudentIdInput(""); } }}>SUBMIT</button>
            <button onClick={enrollMe} style={{backgroundColor: '#007bff', color: 'white'}}>ENROLL_NEW_FACE</button>
            <button className="reset-btn" onClick={() => setLogs([])}>RESET_LOGS</button>
          </div>
        </div>

        <div className={`video-frame ${isDetected ? 'detected' : ''}`}>
          {modelsLoaded ? <Webcam ref={webcamRef} muted style={{ width: '640px', height: '480px' }} /> : <div className="loading-placeholder">LOADING_AI...</div>}
        </div>

        <div className="log-container">
          <div className="log-header">LIVE_LOG: {selectedClass}</div>
          <div className="log-body">
            {logs.map((log, index) => (
              <div key={index} className="log-entry">
                <span className="log-time">[{log.time}]</span> {log.msg}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="status-box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <div>
            <div className="status-label">Active Session: {selectedClass}</div>
            <div className="status-text">
              {status.includes("MATCH") ? (
                <>
                  <span className="name-tag">{status.split('(')[0]}</span>
                  <span className="course-tag">{status.includes('(') ? `(${status.split('(')[1]}` : ''}</span>
                </>
              ) : status}
            </div>
          </div>
          <button className="export-btn" onClick={downloadReport}>DOWNLOAD_REPORT</button>
        </div>
      </div>
    </div>
  );
}

export default App;