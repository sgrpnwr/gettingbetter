import * as yup from "yup";

export const onboardingSchema = yup.object({
  firstName: yup.string().required("First name is required").min(2, "At least 2 characters"),
  lastName: yup.string().required("Last name is required").min(2, "At least 2 characters"),
  dob: yup
    .date()
    .typeError("Please enter a valid date")
    .required("Date of birth is required")
    .max(new Date(new Date().setFullYear(new Date().getFullYear() - 10)), "Must be at least 10 years old")
    .min(new Date(new Date().setFullYear(new Date().getFullYear() - 100)), "Invalid date of birth"),
  gender: yup
    .string()
    .required("Please select your gender")
    .oneOf(["male", "female", "other", "prefer_not_to_say"] as const),
  height: yup
    .number()
    .typeError("Please enter a valid height")
    .required("Height is required")
    .min(100, "Min 100 cm")
    .max(250, "Max 250 cm"),
  weight: yup
    .number()
    .typeError("Please enter a valid weight")
    .required("Weight is required")
    .min(20, "Min 20 kg")
    .max(300, "Max 300 kg"),
  bloodGroup: yup
    .string()
    .required("Please select your blood group")
    .oneOf(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const),
  fitnessGoal: yup
    .string()
    .required("Please select your fitness goal")
    .oneOf(["weight_loss", "muscle_gain", "general_fitness", "sports_performance", "rehabilitation"] as const),
  referralType: yup
    .string()
    .required("Please let us know how you found us")
    .oneOf(["person", "instagram", "facebook", "others"] as const, "Please let us know how you found us"),
  referralName: yup
    .string()
    .when("referralType", {
      is: "person",
      then: (s) => s.required("Please enter their name").min(2, "At least 2 characters"),
      otherwise: (s) => s.optional(),
    })
    .default(""),
});

export type OnboardingFormValues = yup.InferType<typeof onboardingSchema>;
