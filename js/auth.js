
// 관리자 계정
const ADMIN_ID = "hsbin0828";
const ADMIN_PW = "1234";

// 로그인 함수 (관리자)
function loginAdmin() {
  const id = document.getElementById("adminId").value;
  const pw = document.getElementById("adminPw").value;

  if (id === ADMIN_ID && pw === ADMIN_PW) {
    localStorage.setItem("role", "admin");
    location.href = "index.html"; // 로그인 후 홈페이지 이동
  } else {
    alert("아이디 또는 비밀번호 오류");
  }
}

// 로그인 함수 (일반 사용자)
function loginUser() {
  localStorage.setItem("role", "user");
  location.href = "index.html"; // 로그인 후 홈페이지 이동
}

// 로그인/로그아웃 버튼 UI 제어
document.addEventListener("DOMContentLoaded", () => {
  const role = localStorage.getItem("role");

  const loginModal = document.getElementById("loginModal");
  const loginBtn = document.getElementById("loginBtn");
  const logoutBtn = document.getElementById("logoutBtn");

  if (role) {
    // 로그인 되어 있으면 로그인창 숨기고, 로그인 버튼 숨기고, 로그아웃 버튼 표시
    if (loginModal) loginModal.style.display = "none";
    if (loginBtn) loginBtn.style.display = "none";
    if (logoutBtn) logoutBtn.style.display = "inline-block";
  } else {
    // 로그인 안 되어 있으면 로그인 버튼 표시, 로그아웃 버튼 숨기기
    if (loginBtn) loginBtn.style.display = "inline-block";
    if (logoutBtn) logoutBtn.style.display = "none";
  }

  if (logoutBtn) {
    logoutBtn.onclick = () => {
      localStorage.removeItem("role");
      location.href = "index.html"; // 로그아웃 후 홈페이지 이동
    };
  }
});
