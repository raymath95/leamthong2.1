import React from 'react';

interface SparklineProps {
    data: number[];
    width?: number;
    height?: number;
    strokeColor?: string;
    strokeWidth?: number;
}

export const Sparkline: React.FC<SparklineProps> = ({
    data,
    width = 200,
    height = 40,
    strokeColor = '#16a34a', // tailwind green-600
    strokeWidth = 2,
}) => {
    // Need at least two points to draw a line
    if (!data || data.length < 2) {
        return (
            <div style={{ width, height }} className="flex items-center justify-start text-xs text-gray-400">
                ไม่มีข้อมูลเพียงพอสำหรับแนวโน้ม
            </div>
        );
    }

    const maxVal = Math.max(...data);
    const minVal = Math.min(...data);
    
    // To prevent division by zero if all values are the same
    const range = maxVal - minVal === 0 ? 1 : maxVal - minVal;

    // Add some padding to the top and bottom so the line doesn't touch the edges
    const verticalPadding = height * 0.1;
    const effectiveHeight = height - (2 * verticalPadding);

    const points = data
        .map((val, i) => {
            const x = (i / (data.length - 1)) * width;
            // Invert Y coordinate because SVG origin is top-left
            const y = effectiveHeight - ((val - minVal) / range) * effectiveHeight + verticalPadding;
            return `${x.toFixed(2)},${y.toFixed(2)}`;
        })
        .join(' ');

    const lastPoint = points.split(' ').pop()?.split(',');
    const lastValue = data[data.length - 1];

    return (
        <div className="relative" style={{ width, height }}>
            <svg
                width={width}
                height={height}
                viewBox={`0 0 ${width} ${height}`}
                className="overflow-visible"
            >
                <path
                    d={`M ${points}`}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                {lastPoint && (
                     <g>
                        <circle cx={lastPoint[0]} cy={lastPoint[1]} r="3" fill={strokeColor} />
                        <text
                            x={parseFloat(lastPoint[0]) + 5}
                            y={lastPoint[1]}
                            dy="0.32em" // Vertically align text
                            fontSize="10"
                            fill="#374151" // gray-700
                            className="font-semibold"
                        >
                            {lastValue.toFixed(2)}
                        </text>
                    </g>
                )}
            </svg>
        </div>
    );
};