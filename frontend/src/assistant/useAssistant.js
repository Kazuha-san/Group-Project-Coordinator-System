// React hook for managing AI Assistant state and logic
import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  SECURITY_RULES,
  RAG_SYSTEM_PROMPT,
  classifyMessage,
  validateProjectInfo,
  generateProjectPlan,
  ENHANCE_TASK_DESCRIPTION_PROMPT,
  ENHANCE_PROJECT_DESCRIPTION_PROMPT,
  ENHANCE_CONFLICT_DESCRIPTION_PROMPT,
  TOOLS
} from './assistantConfig';
import { 
  callGeminiFlash, 
  callGeminiPro, 
  streamFlashResponse 
} from './geminiClient';
import { getTokensUsed, addTokensUsed, isTokenBudgetExhausted, DAILY_TOKEN_LIMIT } from '@/lib/tokenBudget';
import { getToken } from '@/services/api';

// TODO: Import this when knowledge base is created
import { KNOWLEDGE_BASE } from './knowledge_base';

/**
 * Build project context block for RAG system prompt
 */
const buildProjectContext = (projectId, projectData) => {
  if (!projectId || !projectData) return '';
  return `
Current project: ${projectData.name}
Progress: ${projectData.progress}% complete
Deadline: ${projectData.deadline}
Members: ${projectData.members?.map(m => m.name).join(', ')}
Overdue tasks: ${projectData.overdueTasks || 0}
Open conflicts: ${projectData.openConflicts || 0}
`.trim();
};

const buildAuthHeaders = async () => {
  const token = await getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const useAssistant = (userContext) => {
  // ==================== STATE ====================
  const [mode, setMode] = useState('rag'); // 'rag' or 'agentic'
  const [isOpen, setIsOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [validationConversation, setValidationConversation] = useState([]);
  const [executionProgress, setExecutionProgress] = useState(null);
  const [executionResult, setExecutionResult] = useState(null);
  
  const conversationRef = useRef([]);
  const abortControllerRef = useRef(null);

  // ==================== CONTEXT ====================
  const { userId, projectId, userRole, username } = userContext || {};
  const assistantScope = userId ? `assistant_${userId}` : 'assistant_unknown';
  const [tokensUsed, setTokensUsed] = useState(getTokensUsed(assistantScope));
  const tokenLimit = DAILY_TOKEN_LIMIT;
  const tokenRemaining = Math.max(0, tokenLimit - tokensUsed);
  const isBudgetExhausted = tokensUsed >= tokenLimit;

  useEffect(() => {
    setTokensUsed(getTokensUsed(assistantScope));
  }, [assistantScope]);

  // ==================== CORE FUNCTIONS ====================

  /**
   * Open the assistant chat panel
   */
  const openAssistant = useCallback(() => {
    setIsOpen(true);
  }, []);

  /**
   * Close the assistant chat panel
   */
  const closeAssistant = useCallback(() => {
    setIsOpen(false);
    setMode('rag');
    // Don't clear messages to preserve history
    abortControllerRef.current?.abort();
    setIsLoading(false);
  }, []);

  /**
   * Open the agentic modal (project creation flow)
   */
  const openAgenticModal = useCallback(() => {
    setIsModalOpen(true);
    setMode('agentic');
    setValidationConversation([]);
    setCurrentPlan(null);
    setExecutionProgress(null);
    setExecutionResult(null);
  }, []);

  /**
   * Close the agentic modal
   */
  const closeAgenticModal = useCallback(() => {
    if (currentPlan || validationConversation.length > 0) {
      // Ask for confirmation if there's work in progress
      const confirmed = window.confirm('Are you sure you want to close? Any unsaved work will be lost.');
      if (!confirmed) return;
    }
    setIsModalOpen(false);
    setMode('rag');
    setValidationConversation([]);
    setCurrentPlan(null);
    setExecutionProgress(null);
    setExecutionResult(null);
  }, [currentPlan, validationConversation]);

  /**
   * Add a message to the conversation
   */
  const addMessage = useCallback((role, text) => {
    const newMessage = { role, text, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, newMessage]);
    conversationRef.current = [...conversationRef.current, newMessage];
    return newMessage;
  }, []);

  /**
   * Stream an AI response with typing effect
   */
  const streamAIReply = useCallback(async (prompt, onComplete) => {
    setIsLoading(true);
    abortControllerRef.current = new AbortController();
    
    try {
      let fullResponse = '';
      const onChunk = (chunk) => {
        fullResponse += chunk;
        // Update the last message with the streaming text
        setMessages(prev => {
          const updated = [...prev];
          if (updated.length > 0 && updated[updated.length - 1].role === 'ai') {
            updated[updated.length - 1].text = fullResponse;
          }
          return updated;
        });
      };

      await streamFlashResponse(prompt, onChunk);
      
      if (onComplete) {
        onComplete(fullResponse);
      }
      const estimatedTokens = Math.ceil(fullResponse.length / 4);
      addTokensUsed(assistantScope, estimatedTokens);
      setTokensUsed(getTokensUsed(assistantScope));
      
      conversationRef.current = [
        ...conversationRef.current.filter(m => m.role !== 'ai' || m.text !== ''),
        { role: 'ai', text: fullResponse, timestamp: new Date().toISOString() }
      ];
      
      return fullResponse;
    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('Stream aborted');
      } else {
        console.error('Streaming failed:', error);
        addMessage('ai', `Sorry, I encountered an error: ${error.message}`);
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  }, [addMessage, assistantScope]);

  /**
   * Process a user message in RAG mode
   */
  const processRAGMessage = useCallback(async (userMessage) => {
    let projectContextBlock = '';
    
    // If user has a current project, fetch project data
    if (projectId) {
      try {
        // Fetch project data from backend
        const authHeaders = await buildAuthHeaders();
        const projectResponse = await fetch(`/api/projects/${projectId}`, {
          headers: authHeaders,
        });
        
        if (projectResponse.ok) {
          const projectData = await projectResponse.json();
          // Fetch additional project stats if needed
          const statsResponse = await fetch(`/api/projects/${projectId}/stats`, {
            headers: authHeaders,
          });
          
          let projectStats = {};
          if (statsResponse.ok) {
            projectStats = await statsResponse.json();
          }
          
          // Combine project data with stats
          const fullProjectData = {
            ...projectData,
            progress: projectData.progress || 0,
            deadline: projectData.deadline || 'No deadline set',
            members: projectData.members || [],
            overdueTasks: projectStats.overdue_tasks || 0,
            openConflicts: projectStats.open_conflicts || 0
          };
          
          projectContextBlock = buildProjectContext(projectId, fullProjectData);
        }
      } catch (error) {
        console.error('Failed to fetch project data for context:', error);
        // Continue without project context if fetch fails
      }
    }
    
    const ragPrompt = RAG_SYSTEM_PROMPT(
      KNOWLEDGE_BASE || 'Knowledge base not yet configured. Please ask about NexusConnect features.',
      projectContextBlock
    );
    
    // Add user context variables
    const promptWithUserContext = ragPrompt
      .replace('{username}', username || 'Current User')
      .replace('{userRole}', userRole || 'User');
    
    const fullPrompt = promptWithUserContext + '\n\nUser: ' + userMessage + '\n\nAssistant:';
    
    addMessage('user', userMessage);
    addMessage('ai', ''); // Empty message for streaming
    
    await streamAIReply(fullPrompt);
  }, [addMessage, streamAIReply, projectId, username, userRole]);

  /**
   * Classify a message and handle accordingly
   */
  const classifyAndHandleMessage = useCallback(async (userMessage) => {
    try {
      if (isTokenBudgetExhausted(assistantScope, tokenLimit)) {
        addMessage('user', userMessage);
        addMessage('ai', 'Your daily assistant token budget has been exhausted. Please try again tomorrow.');
        return;
      }

      const isAgentic = await classifyMessage(userMessage, callGeminiFlash);
      
      if (isAgentic) {
        // Switch to agentic mode
        setMode('agentic');
        openAgenticModal();
        
        // Start validation conversation
        const initialValidationResponse = await validateProjectInfo([`User: ${userMessage}`], callGeminiFlash);
        
        setValidationConversation([
          { role: 'user', text: userMessage },
          { role: 'ai', text: initialValidationResponse }
        ]);
      } else {
        // Stay in RAG mode
        await processRAGMessage(userMessage);
      }
    } catch (error) {
      console.error('Classification failed:', error);
      addMessage('ai', `Sorry, I couldn't process your message. Please try again.`);
    }
  }, [openAgenticModal, processRAGMessage, addMessage, assistantScope, tokenLimit]);
  const continueValidation = useCallback(async (userReply) => {
    const newConversation = [
      ...validationConversation,
      { role: 'user', text: userReply }
    ];
    
    setValidationConversation(newConversation);
    
    const conversationText = newConversation
      .map(msg => `${msg.role === 'ai' ? 'Assistant' : 'User'}: ${msg.text}`)
      .join('\n\n');
    const validationResponse = await validateProjectInfo([conversationText], callGeminiFlash);
    
    setValidationConversation(prev => [...prev, { role: 'ai', text: validationResponse }]);
    
    // Check if ready to generate plan
    if (validationResponse.trim() === 'READY_TO_GENERATE') {
      setIsLoading(true);
      try {
        const plan = await generateProjectPlan([conversationText], callGeminiPro);
        setCurrentPlan(plan);
      } catch (error) {
        console.error('Plan generation failed:', error);
        setValidationConversation(prev => [
          ...prev,
          { role: 'ai', text: `Failed to generate project plan: ${error.message}. Please try again.` }
        ]);
      } finally {
        setIsLoading(false);
      }
    }
  }, [validationConversation]);

  /**
   * Execute the generated plan (create project, members, tasks)
   */
  const executePlan = useCallback(async (plan) => {
    if (!userId || !username) {
      throw new Error('User context missing');
    }

    setExecutionProgress({ step: 'Starting...', progress: 0 });
    
    try {
      // 1. Create project
      setExecutionProgress({ step: 'Creating project...', progress: 20 });
      
      // Add current user as leader
      const membersWithLeader = [
        {
          username,
          role: 'leader',
          expertise: 'Project lead',
          assigned_task_indices: []
        },
        ...plan.members
      ];
      
      // Recalculate task indices for new member array
      const taskAssignments = {};
      membersWithLeader.forEach((member, memberIndex) => {
        member.assigned_task_indices?.forEach(taskIndex => {
          if (!taskAssignments[taskIndex]) taskAssignments[taskIndex] = [];
          taskAssignments[taskIndex].push(memberIndex);
        });
      });
      
      // Call backend: POST /api/projects/create
      const authHeaders = await buildAuthHeaders();
      const projectResponse = await fetch('/api/projects/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          name: plan.project.name,
          description: plan.project.description,
          github_repo_url: plan.project.github_repo_url,
          deadline: plan.project.deadline
        })
      });
      
      if (!projectResponse.ok) {
        throw new Error(`Failed to create project: ${projectResponse.statusText}`);
      }
      
      const projectData = await projectResponse.json();
      const projectId = projectData.id;
      
      // 2. Add members
      setExecutionProgress({ step: 'Adding team members...', progress: 40 });
      
      const memberPromises = membersWithLeader.slice(1).map((member, index) => {
        return fetch(`/api/projects/${projectId}/members/add`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders,
          },
          body: JSON.stringify({
            username: member.username,
            role: member.role
          })
        });
      });
      
      await Promise.all(memberPromises);
      
      // 3. Create tasks
      setExecutionProgress({ step: 'Creating tasks...', progress: 60 });
      
      const taskPromises = plan.tasks.map((task, taskIndex) => {
        const assignedMemberIds = taskAssignments[taskIndex]?.map(memberIndex => {
          // In real implementation, we'd need to get the user_id for each member
          // For now, we'll assign to the leader (member index 0) if no specific assignment
          return membersWithLeader[memberIndex || 0].username;
        }) || [username]; // Default to leader
        
        return fetch('/api/tasks/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders,
          },
          body: JSON.stringify({
            project_id: projectId,
            title: task.title,
            description: task.description,
            due_date: task.due_date,
            priority: task.priority,
            assigned_to: assignedMemberIds[0] // Assign to first assigned member
          })
        });
      });
      
      const taskResponses = await Promise.all(taskPromises);
      const taskResults = await Promise.all(taskResponses.map(r => r.ok ? r.json() : null));
      
      // 4. Success
      setExecutionProgress({ step: 'Finalizing...', progress: 100 });
      
      setExecutionResult({
        success: true,
        projectId,
        projectName: plan.project.name,
        memberCount: membersWithLeader.length,
        taskCount: plan.tasks.length,
        createdTasks: taskResults.filter(r => r).map(r => r.title)
      });
      
    } catch (error) {
      console.error('Execution failed:', error);
      setExecutionResult({
        success: false,
        error: error.message
      });
    } finally {
      setTimeout(() => setExecutionProgress(null), 1000);
    }
  }, [userId, username]);

  /**
   * Enhance a task description using Gemini Flash
   */
  const enhanceTaskDescription = useCallback(async (description, whatDone, prerequisites, technologies) => {
    const prompt = ENHANCE_TASK_DESCRIPTION_PROMPT(
      description || '',
      whatDone || '',
      prerequisites || '',
      technologies || ''
    );
    
    try {
      return await callGeminiFlash(prompt);
    } catch (error) {
      console.error('Task enhancement failed:', error);
      throw error;
    }
  }, []);

  /**
   * Enhance a project description using Gemini Flash
   */
  const enhanceProjectDescription = useCallback(async (description, technologies, whatNeedsBuilt, knownConstraints = '') => {
    const prompt = ENHANCE_PROJECT_DESCRIPTION_PROMPT(
      description || '',
      technologies || '',
      whatNeedsBuilt || '',
      knownConstraints || ''
    );
    
    try {
      return await callGeminiFlash(prompt);
    } catch (error) {
      console.error('Project enhancement failed:', error);
      throw error;
    }
  }, []);

  /**
   * Enhance a conflict description using Gemini Flash
   */
  const enhanceConflictDescription = useCallback(async (description, whatHappened, impact) => {
    const prompt = ENHANCE_CONFLICT_DESCRIPTION_PROMPT(
      description || '',
      whatHappened || '',
      impact || ''
    );
    
    try {
      return await callGeminiFlash(prompt);
    } catch (error) {
      console.error('Conflict enhancement failed:', error);
      throw error;
    }
  }, []);

  /**
   * Abort any ongoing AI operation
   */
  const abortOperation = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsLoading(false);
  }, []);

  // ==================== RETURN VALUES ====================
  return {
    // State
    mode,
    isOpen,
    isModalOpen,
    messages,
    isLoading,
    currentPlan,
    validationConversation,
    executionProgress,
    executionResult,
    
    // Actions
    openAssistant,
    closeAssistant,
    openAgenticModal,
    closeAgenticModal,
    addMessage,
    processRAGMessage,
    classifyAndHandleMessage,
    continueValidation,
    executePlan,
    abortOperation,
    
    // Enhancement functions
    enhanceTaskDescription,
    enhanceProjectDescription,
    enhanceConflictDescription,
    
    // Context
    userContext: { userId, projectId, userRole, username },

    // Token budget
    tokensUsed,
    tokenLimit,
    tokenRemaining,
    isBudgetExhausted
  };
};