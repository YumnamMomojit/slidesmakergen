import { GoogleGenAI, Type } from "@google/genai";
import { Slide } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const cleanText = (rawText: string): string => {
    let cleanText = rawText.trim();
    if (cleanText.startsWith("```json")) {
        cleanText = cleanText.substring(7);
    }
    if (cleanText.endsWith("```")) {
        cleanText = cleanText.substring(0, cleanText.length - 3);
    }
    return cleanText.trim();
};

const buildPresentationPrompt = (topic: string): string => {
  return `
    You are a research assistant creating a presentation. The user wants a presentation on the topic: "${topic}".
    Create a presentation with 5-7 slides based on your knowledge.
    For slides that describe a process, a system architecture, a timeline, or a hierarchy, you MUST generate a relevant diagram using Mermaid.js syntax.
    Your final output must be a single, minified JSON object with a key 'slides'. The value should be an array of slide objects.
    Each slide object must have a 'title' (string), 'content' (an array of bullet point strings), and an optional 'mermaidCode' (a string of Mermaid syntax, or null if no diagram is needed).
    Do not include any text, markdown formatting, or code block specifiers (like \`\`\`json) outside of the final, minified JSON object. Your entire response must be ONLY the JSON object itself.
  `;
};

const buildRegeneratePrompt = (topic: string, slide: Slide): string => {
  return `
    You are a research assistant editing a presentation slide about "${topic}".
    The user wants to regenerate a single slide based on its current content.
    The current slide content is:
    - Title: "${slide.title}"
    - Bullet Points: ${JSON.stringify(slide.content)}
    - Mermaid Diagram Code: ${slide.mermaidCode ? `\`\`\`mermaid\n${slide.mermaidCode}\n\`\`\`` : 'None'}

    Please improve and regenerate this single slide. Ensure the content is accurate and well-written. If a diagram is appropriate for the improved content, provide one using Mermaid.js syntax.
    Your final output must be a single, minified JSON object representing just this one slide.
    The object must have a 'title' (string), 'content' (an array of bullet point strings), and an optional 'mermaidCode' (a string of Mermaid syntax, or null).
    Do not include any text, markdown formatting, or code block specifiers (like \`\`\`json) outside of the final, minified JSON object. Your entire response must be ONLY the JSON object itself.
  `;
};


export const generatePresentation = async (topic: string): Promise<Slide[]> => {
  const prompt = buildPresentationPrompt(topic);

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      // FIX: Replaced googleSearch tool with responseSchema to enforce JSON output as per guidelines.
      config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                slides: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            title: { type: Type.STRING },
                            content: {
                                type: Type.ARRAY,
                                items: { type: Type.STRING }
                            },
                            mermaidCode: { type: Type.STRING }
                        },
                        required: ['title', 'content']
                    }
                }
            },
            required: ['slides']
        }
      },
    });

    const parsed = JSON.parse(cleanText(response.text));
    return parsed.slides;

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to generate presentation from API.");
  }
};

export const regenerateSingleSlide = async (topic: string, slide: Slide): Promise<Slide> => {
    const prompt = buildRegeneratePrompt(topic, slide);

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            // FIX: Replaced googleSearch tool with responseSchema to enforce JSON output as per guidelines.
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING },
                        content: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING }
                        },
                        mermaidCode: { type: Type.STRING }
                    },
                    required: ['title', 'content']
                }
            },
        });
        
        const parsedSlide: Slide = JSON.parse(cleanText(response.text));
        return parsedSlide;

    } catch (error) {
        console.error("Error calling Gemini API for slide regeneration:", error);
        throw new Error("Failed to regenerate slide from API.");
    }
};
