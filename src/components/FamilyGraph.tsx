"use client";
import dagre from "dagre";

import ReactFlow, {
    Node,
    Edge,
} from "reactflow";

import "reactflow/dist/style.css";

const dagreGraph = new dagre.graphlib.Graph();

dagreGraph.setDefaultEdgeLabel(() => ({}));

const nodeWidth = 220;
const nodeHeight = 100;

type Props = {
    members: any[];
    relationships: any[];
};

export default function FamilyGraph({
    members,
    relationships,
}: Props) {

    const personNodes: Node[] = members.map(
        (member: any) => ({
            id: member.name,

            position: {
                x: 0,
                y: 0,
            },

            data: {
                label: (
                    <div
                        style={{
                            padding: "10px",
                            fontWeight: "bold",
                            textAlign: "center",
                        }}
                    >
                        {member.name}
                    </div>
                ),
            }
        })
    );
    const spouseRelationships =
        relationships.filter(
            (r: any) =>
                r.relation === "Husband Of" ||
                r.relation === "Wife Of"
        );
    const marriageNodes: Node[] =
        spouseRelationships.map(
            (r: any) => ({
                id: `marriage-${r.from}-${r.to}`,

                position: {
                    x: 0,
                    y: 0,
                },

                data: {
                    label: "❤️",
                },

                style: {
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    fontSize: "18px",
                    padding: 0,
                    border: "1px solid #ccc",
                },
            })
        );
    const nodes: Node[] = [
        ...personNodes,
        ...marriageNodes,
    ];

    const edges: Edge[] = [];

    const addedChildren = new Set<string>();

    relationships
        .filter(
            (r: any) =>
                r.relation === "Father Of" ||
                r.relation === "Mother Of"
        )
        .forEach((r: any, index: number) => {

            const spouseLink =
                spouseRelationships.find(
                    (s: any) =>
                        s.from === r.from ||
                        s.to === r.from
                );

            if (spouseLink) {

                const marriageId =
                    `marriage-${spouseLink.from}-${spouseLink.to}`;

                const key =
                    `${marriageId}-${r.to}`;

                if (!addedChildren.has(key)) {

                    addedChildren.add(key);

                    edges.push({
                        id: key,
                        source: marriageId,
                        target: r.to,
                    });

                }

            } else {

                edges.push({
                    id: `child-${index}`,
                    source: r.from,
                    target: r.to,
                });

            }

        });
    dagreGraph.setGraph({
        rankdir: "TB",
    });
    const spouseEdges: Edge[] =
        spouseRelationships.flatMap(
            (r: any) => [

                {
                    id: `sp1-${r.from}`,
                    source: r.from,
                    target: `marriage-${r.from}-${r.to}`,
                },

                {
                    id: `sp2-${r.to}`,
                    source: r.to,
                    target: `marriage-${r.from}-${r.to}`,
                },

            ]
        );

    nodes.forEach((node) => {

        const isMarriage =
            node.id.startsWith(
                "marriage-"
            );

        dagreGraph.setNode(
            node.id,
            {
                width:
                    isMarriage
                        ? 40
                        : nodeWidth,

                height:
                    isMarriage
                        ? 40
                        : nodeHeight,
            }
        );

    });

    [...edges, ...spouseEdges]
        .forEach((edge) => {

            dagreGraph.setEdge(
                edge.source,
                edge.target
            );

        });

    dagre.layout(dagreGraph);
    const layoutedNodes =
        nodes.map((node) => {

            const nodeWithPosition =
                dagreGraph.node(
                    node.id
                );

            node.position = {

                x:
                    nodeWithPosition.x -
                    nodeWidth / 2,

                y:
                    nodeWithPosition.y -
                    nodeHeight / 2,

            };

            return node;

        });


    return (
        <div
            style={{
                width: "100%",
                height: "600px",
            }}
        >
            <ReactFlow
                nodes={layoutedNodes}
                edges={[
                    ...edges,
                    ...spouseEdges,
                ]}
                fitView
            />

        </div>
    );
}