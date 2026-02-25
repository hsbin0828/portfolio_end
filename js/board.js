// =====================
// board.js (FULL CLEAN)
// =====================

const logoutBtn = document.getElementById("logoutBtn");
const role = localStorage.getItem("role");

if (logoutBtn) {
  if (role) logoutBtn.style.display = "block";
  logoutBtn.onclick = () => {
    localStorage.removeItem("role");
    location.href = "index.html";
  };
}

document.addEventListener("DOMContentLoaded", async () => {
  const postForm = document.getElementById("postForm");
  const postsContainer = document.getElementById("postsContainer");
  const sortOrderSelect = document.getElementById("sortOrder");
  const searchInput = document.getElementById("searchInput");
  const noResultsDiv = document.getElementById("noResultsMessage");
  const exportJsonBtn = document.getElementById("exportJsonBtn");

  if (role !== "admin" && postForm) postForm.style.display = "none";

  // ===== GitHub posts.json + 로컬 override(내 브라우저용) =====
  const OVERRIDE_KEY = "posts_override_v1";
  const COMMENT_KEY_PREFIX = "comments_v1_"; // comments_v1_<postId>

  let posts = [];

  function loadOverride() {
    try {
      const raw = localStorage.getItem(OVERRIDE_KEY);
      const data = raw ? JSON.parse(raw) : null;
      if (!data || typeof data !== "object") {
        return { added: [], updated: {}, deleted: [] };
      }
      return {
        added: Array.isArray(data.added) ? data.added : [],
        updated: data.updated && typeof data.updated === "object" ? data.updated : {},
        deleted: Array.isArray(data.deleted) ? data.deleted : [],
      };
    } catch {
      return { added: [], updated: {}, deleted: [] };
    }
  }

  function saveOverride(ov) {
    localStorage.setItem(OVERRIDE_KEY, JSON.stringify(ov));
  }

  function getLocalCommentCount(postId) {
    try {
      const raw = localStorage.getItem(`${COMMENT_KEY_PREFIX}${postId}`);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.length : 0;
    } catch {
      return 0;
    }
  }

  async function loadPosts() {
    // 1) base: data/posts.json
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

    // 2) apply override
    const ov = loadOverride();
    const deletedSet = new Set(ov.deleted || []);

    let merged = base
      .filter((p) => p && typeof p === "object" && !deletedSet.has(p.id))
      .map((p) => (ov.updated && ov.updated[p.id] ? ov.updated[p.id] : p));

    if (Array.isArray(ov.added) && ov.added.length) {
      merged = merged.concat(ov.added);
    }

    // 3) normalize
    posts = merged.map((p) => ({
      id: p.id,
      title: p.title ?? "",
      content: p.content ?? "",
      image: p.image ?? null,
      date: p.date ?? new Date().toISOString(),
      pinned: !!p.pinned,
      tags: Array.isArray(p.tags) ? p.tags : [],
    }));
  }

  // ✅ posts.json 다운로드 (화면에 보이는 최종 posts = base + override)
  if (exportJsonBtn) {
    exportJsonBtn.addEventListener("click", async () => {
      if (!Array.isArray(posts) || posts.length === 0) {
        try {
          await loadPosts();
        } catch (e) {
          console.error(e);
        }
      }

      if (!Array.isArray(posts) || posts.length === 0) {
        alert("포스트를 찾을 수 없습니다. data/posts.json 경로를 확인하세요.");
        return;
      }

      const sorted = [...posts].sort((a, b) => new Date(b.date) - new Date(a.date));

      const blob = new Blob([JSON.stringify(sorted, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = "posts.json";
      a.click();

      URL.revokeObjectURL(url);

      exportJsonBtn.classList.add("success");
      exportJsonBtn.textContent = "✅ 다운로드 완료!";
      setTimeout(() => {
        exportJsonBtn.classList.remove("success");
        exportJsonBtn.textContent = "📥 posts.json 다운로드";
      }, 2000);
    });
  }

  function saveAndRender() {
    renderPosts();
  }

  function renderPosts() {
    if (!postsContainer) return;
    postsContainer.innerHTML = "";

    const query = (searchInput?.value || "").trim().toLowerCase();

    let filteredPosts = [...posts];
    if (query) {
      filteredPosts = filteredPosts.filter(
        (post) =>
          (post.title || "").toLowerCase().includes(query) ||
          (post.content || "").toLowerCase().includes(query) ||
          (post.tags && post.tags.some((t) => (t || "").toLowerCase().includes(query)))
      );
    }

    if (noResultsDiv) noResultsDiv.style.display = filteredPosts.length === 0 ? "block" : "none";

    const sortedPosts = filteredPosts.sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return sortOrderSelect?.value === "old"
        ? new Date(a.date) - new Date(b.date)
        : new Date(b.date) - new Date(a.date);
    });

    sortedPosts.forEach((post) => {
      const card = document.createElement("div");
      card.className = "post-card";

      const titleEl = document.createElement("h3");
      titleEl.textContent = post.title;
      titleEl.style.cursor = "pointer";
      titleEl.onclick = () => (location.href = `post.html?id=${post.id}`);
      titleEl.title = post.title;
      card.appendChild(titleEl);

      // 오른쪽 meta (날짜/댓글수/고정표시)
      const metaEl = document.createElement("div");
      metaEl.className = "post-meta";

      const dateLine = document.createElement("div");
      dateLine.textContent = new Date(post.date).toLocaleDateString();

      const commentLine = document.createElement("div");
      const commentCount = getLocalCommentCount(post.id);
      commentLine.textContent = `💬 ${commentCount}`;

      metaEl.appendChild(dateLine);
      metaEl.appendChild(commentLine);

      if (post.pinned) {
        const pinLine = document.createElement("div");
        pinLine.textContent = "📌 고정";
        metaEl.appendChild(pinLine);
      }

      card.appendChild(metaEl);

      // 관리자 바 (override)
      if (role === "admin") {
        const adminBar = document.createElement("div");
        adminBar.className = "admin-bar";

        const pinBtn = document.createElement("button");
        pinBtn.textContent = post.pinned ? "📌 고정해제" : "📌 고정";
        pinBtn.onclick = () => {
          const ov = loadOverride();
          const updated = { ...post, pinned: !post.pinned };
          ov.updated[post.id] = updated;
          saveOverride(ov);

          posts = posts.map((p) => (p.id === post.id ? updated : p));
          saveAndRender();
        };

        const editBtn = document.createElement("button");
        editBtn.textContent = "✏ 수정";
        editBtn.onclick = () => openEditModal(post.id);

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "🗑 삭제";
        deleteBtn.onclick = () => deletePost(post.id);

        adminBar.appendChild(pinBtn);
        adminBar.appendChild(editBtn);
        adminBar.appendChild(deleteBtn);
        card.appendChild(adminBar);
      }

      // 태그
      if (post.tags && post.tags.length > 0) {
        const tagContainer = document.createElement("div");
        tagContainer.className = "tag-container";

        post.tags.forEach((tag) => {
          const tagEl = document.createElement("span");
          tagEl.className = "tag";
          tagEl.textContent = tag;
          tagEl.style.cursor = "pointer";
          tagEl.onclick = () => {
            if (searchInput) searchInput.value = tag;
            renderPosts();
          };
          tagContainer.appendChild(tagEl);
        });

        card.appendChild(tagContainer);
      }

      postsContainer.appendChild(card);
    });
  }

  // ===== 작성 (admin) : override.added에 저장 =====
  if (postForm) {
    const postTitle = document.getElementById("postTitle");
    const postContent = document.getElementById("postContent");
    const postImage = document.getElementById("postImage");

    postForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const title = postTitle?.value.trim() || "";
      const content = postContent?.value.trim() || "";
      const image = postImage?.files?.[0] || null;
      const tagsInput = document.getElementById("postTags")?.value || "";

      if (!title || !content) return;
      const tags = tagsInput
        ? tagsInput.split(",").map((t) => t.trim()).filter(Boolean)
        : [];

      const finishAdd = (imgDataUrl) => {
        const id = Date.now();
        const newPost = {
          id,
          title,
          content,
          image: imgDataUrl || null,
          date: new Date().toISOString(),
          pinned: false,
          tags,
        };

        const ov = loadOverride();
        ov.added.push(newPost);
        saveOverride(ov);

        posts.push(newPost);
        saveAndRender();
        postForm.reset();
      };

      if (image) {
        const reader = new FileReader();
        reader.onload = () => finishAdd(reader.result);
        reader.readAsDataURL(image);
      } else {
        finishAdd(null);
      }
    });
  }

  function deletePost(id) {
    if (!confirm("삭제할까요?")) return;

    const ov = loadOverride();
    ov.deleted = Array.isArray(ov.deleted) ? ov.deleted : [];
    if (!ov.deleted.includes(id)) ov.deleted.push(id);

    ov.added = (ov.added || []).filter((p) => p.id !== id);
    if (ov.updated && ov.updated[id]) delete ov.updated[id];

    saveOverride(ov);

    posts = posts.filter((p) => p.id !== id);
    saveAndRender();
  }

  // ===== 수정 모달 (admin) : override.updated에 저장 =====
  let editingId = null;

  function openEditModal(id) {
    const target = posts.find((p) => p.id === id);
    if (!target) return;

    editingId = id;
    document.getElementById("editTitle").value = target.title;
    document.getElementById("editContent").value = target.content;
    document.getElementById("editModal").style.display = "flex";
  }
  window.openEditModal = openEditModal;

  const cancelBtn = document.getElementById("cancelEdit");
  if (cancelBtn)
    cancelBtn.onclick = () => {
      document.getElementById("editModal").style.display = "none";
    };

  const saveBtn = document.getElementById("saveEdit");
  if (saveBtn)
    saveBtn.onclick = () => {
      if (editingId === null) return;

      const target = posts.find((p) => p.id === editingId);
      if (!target) return;

      const updated = {
        ...target,
        title: document.getElementById("editTitle").value,
        content: document.getElementById("editContent").value,
      };

      const ov = loadOverride();
      ov.updated[editingId] = updated;

      ov.added = (ov.added || []).map((p) => (p.id === editingId ? updated : p));

      saveOverride(ov);

      posts = posts.map((p) => (p.id === editingId ? updated : p));
      saveAndRender();
      document.getElementById("editModal").style.display = "none";
    };

  sortOrderSelect?.addEventListener("change", renderPosts);
  searchInput?.addEventListener("input", renderPosts);

  await loadPosts();
  renderPosts();
});