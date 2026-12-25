'use client';

import { useEffect, useState } from 'react';
import { Minus, Plus, RotateCcw, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { MapScene } from './scene';

const solid = "size-11 bg-background dark:bg-background dark:hover:bg-accent";

// The 3D map's own buttons. Phones pinch to zoom, so they go without + and −
const ViewControls = ({ scene }: { scene: MapScene }) => {
  const [flat, setFlat] = useState(false);
  const [hint, setHint] = useState(true);

  // The hint goes at the first touch
  useEffect(() => {
    const hide = () => setHint(false);
    window.addEventListener('pointerdown', hide, { once: true });
    return () => window.removeEventListener('pointerdown', hide);
  }, []);

  const toggleFlat = () => {
    setFlat(!flat);
    scene.setFlat(!flat);
  };

  return (<>
    {hint && (
      <p className="absolute left-4 bottom-18 md:bottom-5 rounded-md bg-background px-2 py-1 text-sm text-muted-foreground pointer-events-none">
        <span className="pointer-coarse:hidden">Drag to move, scroll to zoom, right-drag to turn</span>
        <span className="hidden pointer-coarse:inline">One finger moves, two zoom and turn</span>
      </p>
    )}
    <div className="absolute right-4 bottom-4 flex gap-2 md:right-5 md:bottom-5">
      <Button variant="outline" size="icon" className={solid} onClick={toggleFlat} aria-label={flat ? "Show the map in 3D" : "Show the map flat"}>
        {flat ? "3D" : "2D"}
      </Button>
      <Button variant="outline" size="icon" className={solid} onClick={() => scene.turn(-0.5)} aria-label="Turn the map left">
        <RotateCcw />
      </Button>
      <Button variant="outline" size="icon" className={solid} onClick={() => scene.turn(0.5)} aria-label="Turn the map right">
        <RotateCw />
      </Button>
      <Button variant="outline" size="icon" className={`${solid} max-md:hidden`} onClick={() => scene.zoom(1.5)} aria-label="Zoom in">
        <Plus />
      </Button>
      <Button variant="outline" size="icon" className={`${solid} max-md:hidden`} onClick={() => scene.zoom(1 / 1.5)} aria-label="Zoom out">
        <Minus />
      </Button>
    </div>
  </>);
};

export default ViewControls;
