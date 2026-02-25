const params = new URLSearchParams(location.search);
const postId = Number(params.get("id"));

const role = localStorage.getItem("role");

// 댓글은 상세에서만, 각 브라우저 localStorage에 저장
const COMMENT_KEY_PREFIX = "comments_v1_";
const OVERRIDE_KEY = "posts_override_v1";

function loadOverride() {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    const data = raw ? JSON.parse(raw) : null;
    if (!data || typeof data !== "object") return { added: [], updated: {}, deleted: [] };
    return {
      added: Array.isArray(data.added) ? data.added : [],
      updated: data.updated && typeof data.updated === "object" ? data.updated : {},
      deleted: Array.isArray(data.deleted) ? data.deleted : [],
    };
  } catch {
    return { added: [], updated: {}, deleted: [] };
  }
}

async function loadPosts() {
  let base = [];
  try {
    const res = await fetch(new URL(`data/posts.json?v=${Date.now()}`, location.href));
    if (!res.ok) throw new Error("posts.json 로드 실패");
    const data = await res.json();
    base = Array.isArray(data) ? data : [];
  } catch (e) {
    console.error(e);
    base = [];
  }

  const ov = loadOverride();
  const deletedSet = new Set(ov.deleted || []);

  let merged = base
    .filter(p => p && typeof p === "object" && !deletedSet.has(p.id))
    .map(p => (ov.updated && ov.updated[p.id]) ? ov.updated[p.id] : p);

  if (Array.isArray(ov.added) && ov.added.length) {
    merged = merged.concat(ov.added);
  }

  return merged.map(p => ({
    id: p.id,
    title: p.title ?? "",
    content: p.content ?? "",
    image: p.image ?? null,
    date: p.date ?? new Date().toISOString(),
    pinned: !!p.pinned,
    tags: Array.isArray(p.tags) ? p.tags : [],
  }));
}

function loadComments(id) {
  try {
    const raw = localStorage.getItem(`${COMMENT_KEY_PREFIX}${id}`);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveComments(id, comments) {
  localStorage.setItem(`${COMMENT_KEY_PREFIX}${id}`, JSON.stringify(comments));
}

(async () => {
  const posts = await loadPosts();
  const post = posts.find(p => p.id === postId);

  if (!post) {
    alert("글을 찾을 수 없습니다.");
    location.href = "board.html";
    return;
  }

  // 로그인/로그아웃 버튼(있으면)
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    if (role) logoutBtn.style.display = "block";
    logoutBtn.onclick = () => {
      localStorage.removeItem("role");
      location.href = "index.html";
    };
  }

  // 게시글 내용
  document.getElementById("postTitle").textContent = post.title;
  document.getElementById("postContent").innerHTML = post.content.replace(/\n/g, "<br>");
  document.getElementById("postDate").textContent = new Date(post.date).toLocaleString();

  const postImageEl = document.getElementById("postImage");
  if (postImageEl) {
    if (post.image) {
      postImageEl.src = post.image;
    } else {
      postImageEl.style.display = "none";
    }
  }

  // ===== 댓글 (상세에서만) =====
  const commentList = document.getElementById("commentList");
  const addCommentBtn = document.getElementById("addComment");
  const commentName = document.getElementById("commentName");
  const commentText = document.getElementById("commentText");

  let comments = loadComments(post.id);

  function renderComments() {
    commentList.innerHTML = "";

    comments.forEach((c, i) => {
      const div = document.createElement("div");
      div.className = "comment-row";
      div.innerHTML = `<strong>${c.name}</strong>: ${c.text} <span>${new Date(c.date).toLocaleString()}</span>`;

      const delBtn = document.createElement("button");
      delBtn.textContent = "삭제";
      delBtn.onclick = () => {
        if (confirm("댓글을 삭제하시겠습니까?")) {
          comments.splice(i, 1);
          saveComments(post.id, comments);
          renderComments();
        }
      };
      div.appendChild(delBtn);
      commentList.appendChild(div);
    });
  }

  if (addCommentBtn) {
    addCommentBtn.onclick = () => {
      if (!commentName.value || !commentText.value) return;
      comments.push({
        name: commentName.value,
        text: commentText.value,
        date: new Date().toISOString()
      });
      commentName.value = "";
      commentText.value = "";
      saveComments(post.id, comments);
      renderComments();
    };
  }

  renderComments();
})();