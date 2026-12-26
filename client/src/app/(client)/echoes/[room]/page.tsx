'use client';
import { useParams } from 'next/navigation';
import { EchoExperience } from '@/components/experience/EchoExperience';
export default function Room(){const {room}=useParams<{room:string}>();return <EchoExperience room={room}/>;}
