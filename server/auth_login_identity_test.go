package server

import (
	"net/http/httptest"
	"net/url"
	"os"
	"strings"
	"testing"
)

// TestLoginRejectsOldUsername pins the Task 3 identity swap: the old login
// username ARTEX must be rejected (401) and the new username NOIRSKALA must
// reach the password check (403 while no password is set, not 401).
//
// The test runs against an isolated database (noirskala_t3): the shared test
// DB may already have a password set, in which case both usernames would
// answer 401 (wrong username vs wrong password) and the test could not tell
// them apart. A fresh DB has no password, so the correct username reaches
// the 403 "password not initialized" branch. db.Open creates the database
// if missing (ensureDatabase) and applies the schema idempotently.
func TestLoginRejectsOldUsername(t *testing.T) {
	base := os.Getenv("NOIRSKALA_PG_DSN")
	if base == "" {
		t.Skip("NOIRSKALA_PG_DSN required for login identity test")
	}
	u, err := url.Parse(base)
	if err != nil {
		t.Fatalf("parse NOIRSKALA_PG_DSN: %v", err)
	}
	u.Path = "/noirskala_t3"
	t.Setenv("NOIRSKALA_PG_DSN", u.String())

	m, err := NewManager(t.TempDir(), "")
	if err != nil {
		t.Skipf("postgres unavailable (%v)", err)
	}
	defer m.Close()
	s := &Server{m: m}

	post := func(username string) int {
		body := strings.NewReader(`{"username":"` + username + `","password":"x"}`)
		w := httptest.NewRecorder()
		s.authLogin(w, httptest.NewRequest("POST", "/api/auth/login", body))
		return w.Code
	}
	if code := post("ARTEX"); code != 401 {
		t.Fatalf("old username ARTEX: status=%d want 401", code)
	}
	if code := post("NOIRSKALA"); code != 403 {
		t.Fatalf("new username NOIRSKALA: status=%d want 403 (password unset, reached password check)", code)
	}
}
