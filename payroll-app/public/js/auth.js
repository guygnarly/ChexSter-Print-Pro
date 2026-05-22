// ── Auth Module ──

function signInWithGoogle() {
  auth.signInWithPopup(googleProvider).catch(err => {
    showToast('Sign-in failed: ' + err.message, 'error');
  });
}

function signOut() {
  if (!confirm('Sign out of CheckPrint Pro?')) return;
  auth.signOut();
}

// Auth state listener — controls which screen is shown
auth.onAuthStateChanged(async user => {
  if (user) {
    // Show app
    document.getElementById('loginScreen').style.display  = 'none';
    document.getElementById('appShell').style.display = 'grid';
    document.getElementById('userName').textContent   = user.displayName || user.email;
    document.getElementById('userAvatar').src         = user.photoURL || '';

    // Boot app
    await AppState.init(user);
    await logAudit('system', 'User signed in', user.email);
    navigate('dashboard');
  } else {
    // Show login
    document.getElementById('loginScreen').style.display  = 'flex';
    document.getElementById('appShell').style.display = 'none';
  }
});
