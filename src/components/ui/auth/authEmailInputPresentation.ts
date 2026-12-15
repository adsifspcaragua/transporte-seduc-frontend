import {
  authInputClassName,
  authInputLabelClassName,
  authInputPlaceholderClassName,
} from "@/components/ui/auth/authPresentation";

export const authEmailInputPresentation = {
  className: `${authInputClassName} ${authInputPlaceholderClassName}`,
  labelClassName: authInputLabelClassName,
  placeholder: "Digite seu e-mail",
};
