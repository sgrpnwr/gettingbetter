import * as yup from "yup";

export const profileSchema = yup.object({
  firstName: yup.string().required("Required").min(2, "At least 2 characters"),
  lastName: yup.string().required("Required").min(2, "At least 2 characters"),
  dob: yup
    .date()
    .typeError("Invalid date")
    .required("Required")
    .max(new Date(new Date().setFullYear(new Date().getFullYear() - 10)), "Must be at least 10 years old"),
  gender: yup.string().required("Required").oneOf(["male", "female", "other", "prefer_not_to_say"] as const),
  height: yup.number().typeError("Must be a number").required("Required").min(100).max(250),
  weight: yup.number().typeError("Must be a number").required("Required").min(20).max(300),
  bloodGroup: yup.string().required("Required").oneOf(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const),
  fitnessGoal: yup.string().required("Required"),
});

export type ProfileFormValues = yup.InferType<typeof profileSchema>;
