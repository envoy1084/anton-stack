import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: Home });

import { Button, useTheme } from "@heroui/react";

function Home() {
  const { setTheme } = useTheme();
  return (
    <div className="p-8">
      <Button>Purple Button</Button>
      <Button onClick={() => setTheme("light")}>Light Theme</Button>
      <Button onClick={() => setTheme("dark")}>Dark Theme</Button>
    </div>
  );
}
