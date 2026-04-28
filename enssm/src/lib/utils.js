// Generate or retrieve a unique student ID stored in localStorage
export const getStudentId = () => {
  let studentId = localStorage.getItem('enssm_student_id');
  if (!studentId) {
    studentId = 'student_' + crypto.randomUUID();
    localStorage.setItem('enssm_student_id', studentId);
  }
  return studentId;
};

// Format date
export const formatDate = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('fr-FR', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
};

// Get file type from name
export const getFileType = (filename) => {
  const ext = filename.split('.').pop().toLowerCase();
  if (ext === 'pdf') return 'pdf';
  if (['ppt', 'pptx'].includes(ext)) return 'pptx';
  return 'other';
};
