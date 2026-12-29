import { redirect } from "next/navigation";

// Sign up lives on the login page
export default function Signup() {
  redirect("/login#signup");
}
