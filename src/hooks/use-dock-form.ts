import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { EXAMPLE_PROMPTS } from "@/lib/spec/standard";

const isDev = process.env.NODE_ENV === "development";
const defaultValues = { prompt: isDev ? EXAMPLE_PROMPTS[0] : "" };

const promptSchema = z.object({ prompt: z.string().trim().min(3, "Describe the dashboard you want").max(600, "Keep it under 600 characters") });
export type PromptValues = z.infer<typeof promptSchema>;

export const useDockForm = () => useForm<PromptValues>({ defaultValues, resolver: zodResolver(promptSchema) });
