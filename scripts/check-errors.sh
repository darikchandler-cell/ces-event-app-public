#!/bin/bash

# Error checking script for Git and Vercel operations
# Usage: ./scripts/check-errors.sh [git|vercel|all]

set -e

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

check_git() {
    echo -e "${YELLOW}🔍 Checking Git status...${NC}"
    
    # Check if in git repository
    if ! git rev-parse --git-dir > /dev/null 2>&1; then
        echo -e "${RED}❌ Not in a git repository${NC}"
        return 1
    fi
    
    # Check for uncommitted changes
    if ! git diff-index --quiet HEAD --; then
        echo -e "${YELLOW}⚠️  Uncommitted changes detected${NC}"
        git status --short
    else
        echo -e "${GREEN}✅ Working directory clean${NC}"
    fi
    
    # Check branch
    BRANCH=$(git branch --show-current)
    echo -e "Current branch: ${BRANCH}"
    
    # Check if behind/ahead of remote
    git fetch --quiet 2>/dev/null || true
    LOCAL=$(git rev-parse @)
    REMOTE=$(git rev-parse @{u} 2>/dev/null || echo "")
    
    if [ -n "$REMOTE" ]; then
        if [ "$LOCAL" != "$REMOTE" ]; then
            echo -e "${YELLOW}⚠️  Local branch differs from remote${NC}"
            git status -sb
        else
            echo -e "${GREEN}✅ Local branch in sync with remote${NC}"
        fi
    else
        echo -e "${YELLOW}⚠️  No remote tracking branch${NC}"
    fi
    
    # Check for sensitive files
    if git ls-files | grep -qE "\.env$|\.env\.local$|secrets/"; then
        echo -e "${RED}❌ WARNING: Sensitive files may be tracked!${NC}"
        git ls-files | grep -E "\.env$|\.env\.local$|secrets/"
    else
        echo -e "${GREEN}✅ No sensitive files in git${NC}"
    fi
}

check_vercel() {
    echo -e "${YELLOW}🔍 Checking Vercel status...${NC}"
    
    # Check if Vercel CLI is installed
    if ! command -v vercel &> /dev/null; then
        echo -e "${RED}❌ Vercel CLI not installed${NC}"
        return 1
    fi
    
    # Check authentication
    if ! vercel whoami &> /dev/null; then
        echo -e "${RED}❌ Not authenticated with Vercel${NC}"
        echo "Run: vercel login"
        return 1
    else
        USER=$(vercel whoami 2>/dev/null)
        echo -e "${GREEN}✅ Authenticated as: ${USER}${NC}"
    fi
    
    # Check project link
    if [ ! -f ".vercel/project.json" ]; then
        echo -e "${YELLOW}⚠️  Project not linked to Vercel${NC}"
        echo "Run: vercel link"
    else
        echo -e "${GREEN}✅ Project linked${NC}"
        cat .vercel/project.json | jq -r '.projectName' | sed 's/^/  Project: /'
    fi
    
    # Check environment variables
    echo -e "${YELLOW}Checking environment variables...${NC}"
    ENV_COUNT=$(vercel env ls 2>/dev/null | grep -c "Encrypted" || echo "0")
    if [ "$ENV_COUNT" -gt 0 ]; then
        echo -e "${GREEN}✅ ${ENV_COUNT} environment variables configured${NC}"
    else
        echo -e "${YELLOW}⚠️  No environment variables found${NC}"
    fi
    
    # Check recent deployments
    echo -e "${YELLOW}Checking recent deployments...${NC}"
    LATEST=$(vercel ls --prod 2>/dev/null | head -3 | tail -1 || echo "")
    if [ -n "$LATEST" ]; then
        if echo "$LATEST" | grep -q "● Error"; then
            echo -e "${RED}❌ Latest deployment failed${NC}"
        elif echo "$LATEST" | grep -q "● Ready"; then
            echo -e "${GREEN}✅ Latest deployment successful${NC}"
        else
            echo -e "${YELLOW}⚠️  Deployment status: ${LATEST}${NC}"
        fi
    fi
}

check_all() {
    echo -e "${YELLOW}🔍 Running all checks...${NC}\n"
    check_git
    echo ""
    check_vercel
}

case "${1:-all}" in
    git)
        check_git
        ;;
    vercel)
        check_vercel
        ;;
    all)
        check_all
        ;;
    *)
        echo "Usage: $0 [git|vercel|all]"
        exit 1
        ;;
esac

echo ""
echo -e "${GREEN}✅ Error check complete${NC}"


