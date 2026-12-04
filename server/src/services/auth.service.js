import { auth } from "../config/auth.js"

/** An expected auth failure (wrong password, not signed in) with the status to send. */
function authError(status, message) {
  return Object.assign(new Error(message), { status, expected: true })
}

export async function signUp({ email, password, name }) {
  const { data, error } = await auth.signUp.email({
    email,
    password,
    name: name ?? email.split("@")[0],
  })
  if (error) throw authError(error.status ?? 400, error.message)
  return data.user
}

export async function signIn({ email, password }) {
  const { data, error } = await auth.signIn.email({ email, password })
  if (error) throw authError(401, "Wrong email or password")
  return data.user
}

export async function signOut() {
  await auth.signOut()
}

export async function getCurrentUser() {
  const { data } = await auth.getSession()
  if (!data?.user) throw authError(401, "Not signed in")
  return data.user
}
